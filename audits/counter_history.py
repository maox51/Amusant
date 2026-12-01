from tempfile import TemporaryFile

from django.http import FileResponse
from django.utils import timezone
from openpyxl import Workbook
from openpyxl.cell import WriteOnlyCell
from openpyxl.cell.cell import ILLEGAL_CHARACTERS_RE
from openpyxl.styles import Alignment, Font, PatternFill
from rest_framework.pagination import PageNumberPagination
from rest_framework.views import APIView

from rooms.access import CatalogAccess
from .dashboard import DashboardScope, HistoryFilters


class CounterHistoryPagination(PageNumberPagination):
    page_size = 25


class CounterHistoryView(APIView):
    permission_classes = [CatalogAccess]

    def get(self, request):
        scope = DashboardScope(request, HistoryFilters)
        paginator = CounterHistoryPagination()
        page = paginator.paginate_queryset(scope.readings.values(
            'id', 'fecha_hora', 'coin_in', 'coin_out', 'jackpot', 'verificacion_humana',
            'maquina__numero_maquina', 'maquina__sala__nombre', 'usuario__username',
        ), request, view=self)
        response = paginator.get_paginated_response([
            {
                'id': row['id'], 'date': row['fecha_hora'], 'room': row['maquina__sala__nombre'],
                'machine': row['maquina__numero_maquina'], 'auditor': row['usuario__username'],
                'coin_in': str(row['coin_in']), 'coin_out': str(row['coin_out']),
                'jackpot': str(row['jackpot']), 'verified': row['verificacion_humana'],
            }
            for row in page
        ])
        response.data['timezone'] = str(scope.timezone)
        return response


class CounterExportView(APIView):
    permission_classes = [CatalogAccess]

    def get(self, request):
        scope = DashboardScope(request, HistoryFilters)
        rows = scope.readings.values_list(
            'fecha_hora', 'maquina__sala__nombre', 'maquina__numero_maquina',
            'usuario__username', 'coin_in', 'coin_out', 'jackpot', 'verificacion_humana',
        ).iterator(chunk_size=2000)
        file = TemporaryFile()
        try:
            write_counters(file, rows, scope.timezone)
            file.seek(0)
            suffix = '_todo' if scope.days == 'all' else f'_{scope.days}d'
            return FileResponse(
                file, as_attachment=True, filename=f'contadores_{timezone.localdate(timezone=scope.timezone)}{suffix}.xlsx',
                content_type='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
            )
        except BaseException:
            file.close()
            raise


def new_counter_sheet(workbook, number, tz):
    sheet = workbook.create_sheet('Contadores' if number == 1 else f'Contadores {number}')
    sheet.freeze_panes = 'D2'
    for column, width in zip('ABCDEFGH', (30, 29, 16, 16, 16, 16, 23, 19)):
        sheet.column_dimensions[column].width = width
    headers = [f'Fecha ({tz})', 'Sala', 'Máquina', 'Coin In', 'Coin Out', 'Jackpot', 'Usuario', 'Verificación']
    cells = []
    for header in headers:
        cell = WriteOnlyCell(sheet, value=header)
        cell.font = Font(bold=True, color='FFFFFF')
        cell.fill = PatternFill('solid', fgColor='173A49')
        cell.alignment = Alignment(vertical='center')
        cells.append(cell)
    sheet.row_dimensions[1].height = 21
    sheet.append(cells)
    return sheet


def write_counters(file, rows, tz):
    workbook = Workbook(write_only=True)
    sheet_number = 1
    sheet = new_counter_sheet(workbook, sheet_number, tz)
    row_number = 1
    for date, room, machine, auditor, coin_in, coin_out, jackpot, verified in rows:
        if row_number == 1_048_576:
            sheet.auto_filter.ref = f'A1:H{row_number}'
            sheet.close()
            sheet_number += 1
            sheet = new_counter_sheet(workbook, sheet_number, tz)
            row_number = 1

        local_date = timezone.localtime(date, tz).replace(tzinfo=None)
        date_cell = WriteOnlyCell(sheet, value=local_date)
        date_cell.number_format = 'dd/mm/yyyy hh:mm:ss'
        text_cells = []
        for text in (room, machine, auditor):
            cell = WriteOnlyCell(sheet, value=ILLEGAL_CHARACTERS_RE.sub("", text))
            cell.data_type = 's'
            text_cells.append(cell)
        counters = []
        for value in (coin_in, coin_out, jackpot):
            cell = WriteOnlyCell(sheet, value=value)
            cell.number_format = '#,##0.00'
            counters.append(cell)
        room_cell, machine_cell, auditor_cell = text_cells
        sheet.append([date_cell, room_cell, machine_cell, *counters, auditor_cell, 'Verificada' if verified else 'Pendiente'])
        row_number += 1
    sheet.auto_filter.ref = f'A1:H{row_number}'
    workbook.save(file)
