# readings/services.py
import json
import base64
from openai import OpenAI
from django.conf import settings

class OpenAIVisionService:
    def __init__(self):
        # Inicializamos el cliente con la llave configurada en settings
        self.client = OpenAI(api_key=settings.OPENAI_API_KEY)

    def analyze_meter_image(self, base64_image: str) -> dict:
        """
        Envía la imagen en formato base64 a GPT-4o y extrae los contadores.
        Retorna un diccionario estructurado con coin_in, coin_out y jackpot.
        """
        
        # Prompt de sistema para darle contexto al modelo
        prompt = (
            "Eres un auditor experto en contabilidad de casinos con atención milimétrica a los detalles. "
            "Tu tarea es analizar la fotografía de la pantalla de diagnóstico o contadores (meters) de una máquina tragamonedas. "
            "Debes leer la pantalla línea por línea, de arriba hacia abajo, y extraer los siguientes tres valores con absoluta precisión:\n\n"
            
            "1. COIN IN: Busca la etiqueta exacta 'Coin In' o 'Total Coin In'. Extrae su valor numérico.\n"
            "2. COIN OUT: Busca la etiqueta 'Coin Out', 'Coin Out *' o 'Total Coin Out'. Extrae su valor numérico.\n"
            "3. JACKPOT: Busca etiquetas como 'Attendant Paid Jackpots', 'Attendant Paid Cancelled Credits', 'Handpay' o 'Jackpot'. Extrae su valor numérico.\n\n"
            
            "REGLAS ESTRICTAS:\n"
            "- Presta especial atención a no confundir los números 2, 3, 7 y 8, ya que los píxeles o reflejos de la pantalla pueden distorsionarlos.\n"
            "- Elimina los símbolos de moneda (como US$) y las comas (,). Devuelve únicamente el número en formato decimal (ejemplo: 336375.00).\n"
            "- Solo devuelve 0.0 si el valor genuinamente no aparece en toda la pantalla o está completamente borrado por un reflejo ciego."
        )

        try:
            response = self.client.chat.completions.create(
                model="gpt-4o",
                messages=[
                    {
                        "role": "user",
                        "content": [
                            {"type": "text", "text": prompt},
                            {
                                "type": "image_url",
                                "image_url": {
                                    # Formateamos el base64 para que la API lo reconozca
                                    "url": f"data:image/jpeg;base64,{base64_image}",
                                    "detail": "high"  # Usamos 'high' para resolución óptima de texto
                                }
                            }
                        ]
                    }
                ],
                # Forzamos la salida estructurada en JSON
                response_format={
                    "type": "json_schema",
                    "json_schema": {
                        "name": "meter_readings",
                        "schema": {
                            "type": "object",
                            "properties": {
                                "coin_in": {
                                    "type": "number", 
                                    "description": "Valor numérico del contador Coin In. Usa decimales."
                                },
                                "coin_out": {
                                    "type": "number", 
                                    "description": "Valor numérico del contador Coin Out. Usa decimales."
                                },
                                "jackpot": {
                                    "type": "number", 
                                    "description": "Valor numérico del contador Jackpot o Handpay. Usa decimales."
                                },
                                "confidence": {
                                    "type": "number", 
                                    "description": "Nivel de certeza en la lectura de la imagen (de 0.0 a 1.0)"
                                }
                            },
                            "required": ["coin_in", "coin_out", "jackpot", "confidence"],
                            "additionalProperties": False
                        },
                        "strict": True
                    }
                },
                max_tokens=300
            )

            # La respuesta ya viene como un string JSON estrictamente validado
            result_json = response.choices[0].message.content
            return json.loads(result_json)

        except Exception as e:
            # En un entorno de producción, aquí usaríamos el módulo de logging de Django
            raise Exception(f"Error procesando la imagen con OpenAI: {str(e)}")