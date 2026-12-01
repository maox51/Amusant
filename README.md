# Amusant - Automated Registry & Audit System

Amusant is an innovative, enterprise-grade web application designed to automate and audit the data collection process from electronic gaming machine counters. By integrating Artificial Intelligence (AI) for advanced visual data extraction, the system assists manual entry, accelerates daily operations, and supports auditable records for casino room compliance.

##  Overview & Technical Flow

The system operates under a secure, structured workflow designed for auditors and administrators:
1. **Authentication & Role Detection:** Users log in securely; the system dynamically identifies their role and granular permissions.
2. **Room & Asset Selection:** Auditors select their assigned gaming room (Sala) and filter or select assets by machine type (e.g., Slots, Poker).
3. **AI-Powered Data Extraction:** The auditor captures or uploads photos of the physical counters. The backend interfaces with the OpenAI API using structured vision models to extract critical numeric values (`Coin In`, `Coin Out`, `Jackpot`).
4. **Verification & Audit Persistence:** Data is reviewed by the auditor, saved with the supporting photos for auditing.
5. **Extensible API Layer:** Serves a robust REST API allowing seamless data consumption by external ecosystem platforms or native mobile applications.

---

##  Tech Stack

* **Backend Framework:** Django / Django REST Framework (DRF)
* **Database:** PostgreSQL (Robust, ACID-compliant relational data and JSONB storage)
* **AI Engine:** OpenAI API (GPT-4.1 by default, with Structured Outputs)
* **Containerization & Deployment:** Docker & Docker Compose
* **Architecture:** RESTful API with Token-based Authentication (JWT)

---


## Extracción de contadores con IA

Configura `OPENAI_API_KEY` en el entorno de Django o en su archivo `.env` y reinicia el backend. `OPENAI_VISION_MODEL` permite elegir otro modelo compatible con imágenes y salidas estructuradas. La clave se usa en el servidor. El registro manual sigue disponible cuando el servicio de IA no está configurado.

En **Registro de contadores**, toma una foto con la cámara trasera o adjunta las fotos desde la galería. Pulsa **Extraer contadores con IA**. Revisa la etiqueta y el valor literal de cada sugerencia, selecciona los valores que quieras usar y confirma el cotejo antes de guardar. La extracción y las lecturas usan el mismo control de acceso por máquina y sala.

### Validación de precisión

La captura `auditorias/fotos/2026/07/22/Captura_desde_2026-07-21_22-11-25.png` de la rama `feature/openai-integration` sirve como referencia con estos resultados esperados:

| Contador | Valor esperado |
| --- | ---: |
| Coin In | 336375.00 |
| Coin Out | 271553.25 |
| Jackpot | 8485.00 |

Para medir precisión en campo, compara cada propuesta con una transcripción humana por modelo de máquina. Incluye capturas nítidas, con reflejos, recortadas y con separadores de ambos formatos. Registra por separado coincidencias exactas, valores incorrectos y casos sin propuesta. La etiqueta `Attendant Paid Cancelled Credits` cuenta como un control negativo para Jackpot. El conjunto automatizado comprueba las reglas del servidor con una respuesta de IA simulada.

En el formato de pantalla azul con etiquetas en plural, el caso de regresión comprueba `COINS IN` (11493741), `COINS OUT` (10704597) y `JACKPOTS` (172000). Las filas `PHYSICAL COINS IN`, `PHYSICAL COINS OUT` y `CANCELLED CREDITS` son controles negativos.

## Historial de contadores y Excel

En **Panorama operativo**, selecciona una sala para explorar sus máquinas. Selecciona una máquina para filtrar los indicadores y el historial, o elige **Todas las máquinas de la sala** para consultar las lecturas de la sala completa. El historial usa el período del panorama y permite ampliarlo con **Incluir todo el historial**.

**Exportar a Excel** descarga todas las lecturas que coinciden con el historial filtrado, incluidas las de otras páginas. El archivo conserva los códigos de máquina como texto y los contadores como números con dos decimales. La API aplica los mismos permisos a la tabla y a la descarga.

Los períodos del panorama, las fechas del historial y las celdas de Excel usan la hora de Nicaragua (`America/Managua`, UTC−6). Las lecturas existentes se muestran en esa zona a partir del mismo instante almacenado.

En el menú **Registros de auditoría** o en la tabla del panorama, pulsa **Ver detalle** para comparar los contadores, la verificación y las fotos adjuntas. Abre **Ampliar imagen** para revisar la evidencia con más detalle. Las fotos se consultan con los mismos permisos que la lectura.
