import { useState } from 'react';
import axiosClient from '../../../api/axiosClient';
import toast from 'react-hot-toast'; // Importante: Añadimos toast aquí

export const useCaptureReading = (machineId: number, onSuccess: () => void) => {
  const [coinIn, setCoinIn] = useState('');
  const [coinOut, setCoinOut] = useState('');
  const [jackpot, setJackpot] = useState('');
  const [observaciones, setObservaciones] = useState('');
  const [images, setImages] = useState<File[]>([]);
  
  const [loading, setLoading] = useState(false);
  const [analyzing, setAnalyzing] = useState(false); // Nuevo estado para la IA
  const [error, setError] = useState<string | null>(null);

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const selectedFiles = Array.from(e.target.files);
      setImages((prevImages) => [...prevImages, ...selectedFiles]);
    }
  };

  const removeImage = (indexToRemove: number) => {
    setImages((prevImages) => prevImages.filter((_, index) => index !== indexToRemove));
  };

  // --- LÓGICA DE INTELIGENCIA ARTIFICIAL CON COMPRESIÓN ---
  const fileToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = (event) => {
        const img = new Image();
        img.src = event.target?.result as string;
        
        img.onload = () => {
          // 1. Crear un canvas para redimensionar la imagen
          const canvas = document.createElement('canvas');
          const MAX_WIDTH = 1600; // Resolución óptima para OCR de OpenAI
          const MAX_HEIGHT = 1600;
          let width = img.width;
          let height = img.height;

          // 2. Calcular la nueva proporción manteniendo el aspecto
          if (width > height) {
            if (width > MAX_WIDTH) {
              height = Math.round((height *= MAX_WIDTH / width));
              width = MAX_WIDTH;
            }
          } else {
            if (height > MAX_HEIGHT) {
              width = Math.round((width *= MAX_HEIGHT / height));
              height = MAX_HEIGHT;
            }
          }

          canvas.width = width;
          canvas.height = height;

          // 3. Dibujar la imagen redimensionada
          const ctx = canvas.getContext('2d');
          ctx?.drawImage(img, 0, 0, width, height);

          // 4. Exportar como JPEG con calidad del 70% (reduce el peso drásticamente)
          const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
          
          // 5. Retornar solo el string Base64 limpio
          resolve(dataUrl.split(',')[1]);
        };
        img.onerror = (error) => reject(error);
      };
      reader.onerror = (error) => reject(error);
    });
  };

  const extractDataWithIA = async (file: File) => {
    setAnalyzing(true);
    const toastId = toast.loading('Analizando contadores con Inteligencia Artificial...');
    
    try {
      const base64Image = await fileToBase64(file);
      
      // Llamamos al nuevo endpoint que creamos en Django
      const response = await axiosClient.post('readings/process-ocr/', {
        base64_image: base64Image
      });

      const { coin_in, coin_out, jackpot: jackpot_ia, confidence } = response.data;

      // Autocompletamos los inputs
      setCoinIn(coin_in.toString());
      setCoinOut(coin_out.toString());
      setJackpot(jackpot_ia.toString());

      if (coin_in === 0 && coin_out === 0 && jackpot_ia === 0) {
        toast.error('La IA no detectó contadores en esta imagen. Verifica la fotografía.', { id: toastId, duration: 5000 });
      } else {
        toast.success('¡Datos extraídos y autocompletados con éxito!', { id: toastId });
        
        // Si extrajo datos pero la confianza es baja, lanza advertencia
        if (confidence < 0.7) {
          toast.error('Atención: La imagen no es del todo clara. Por favor, verifica los valores ingresados.', { duration: 6000 });
        }
      }

    } catch (err: any) {
      toast.error('Error al procesar la imagen con la IA.', { id: toastId });
    } finally {
      setAnalyzing(false);
    }
  };
  // -----------------------------------------------

  const handleSubmitReading = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (Number(coinIn) < 0 || Number(coinOut) < 0 || Number(jackpot) < 0) {
      setError('Los valores de los contadores no pueden ser números negativos.');
      return;
    }

    setLoading(true);
    setError(null);

    const formData = new FormData();
    formData.append('maquina', machineId.toString());
    formData.append('coin_in', coinIn);
    formData.append('coin_out', coinOut);
    formData.append('jackpot', jackpot);
    
    if (observaciones.trim()) {
      formData.append('observaciones', observaciones.trim());
    }

    images.forEach((image) => {
      formData.append('uploaded_images', image);
    });

    try {
      // Mantenemos tu endpoint original de guardado
      await axiosClient.post('audits/lecturas/', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });
      onSuccess();
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Error al enviar la lectura al servidor.');
    } finally {
      setLoading(false);
    }
  };

  return {
    coinIn, setCoinIn,
    coinOut, setCoinOut,
    jackpot, setJackpot,
    observaciones, setObservaciones,
    images, handleImageChange, removeImage,
    loading, analyzing, error, handleSubmitReading, extractDataWithIA
  };
};