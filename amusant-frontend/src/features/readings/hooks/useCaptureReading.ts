import { useState } from 'react';
import axiosClient from '../../../api/axiosClient';

export const useCaptureReading = (machineId: number, onSuccess: () => void) => {
  const [coinIn, setCoinIn] = useState('');
  const [coinOut, setCoinOut] = useState('');
  const [jackpot, setJackpot] = useState('');
  const [observaciones, setObservaciones] = useState('');
  const [images, setImages] = useState<File[]>([]);
  
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      // We convert the JavaScript FileList into a native array []
      const selectedFiles = Array.from(e.target.files);
      setImages((prevImages) => [...prevImages, ...selectedFiles]);
    }
  };

  const removeImage = (indexToRemove: number) => {
    setImages((prevImages) => prevImages.filter((_, index) => index !== indexToRemove));
  };

  const handleSubmitReading = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Client Validation Rule: Counters cannot be negative
    if (Number(coinIn) < 0 || Number(coinOut) < 0 || Number(jackpot) < 0) {
      setError('Los valores de los contadores no pueden ser números negativos.');
      return;
    }

    setLoading(true);
    setError(null);

    // Prepare the Multipart/Form-Data body to mix text and binaries
    const formData = new FormData();
    formData.append('maquina', machineId.toString());
    formData.append('coin_in', coinIn);
    formData.append('coin_out', coinOut);
    formData.append('jackpot', jackpot);
    
    // Comments are optional
    if (observaciones.trim()) {
      formData.append('observaciones', observaciones.trim());
    }

    // Attach the image array under the exact key that Django expects.
    images.forEach((image) => {
      formData.append('uploaded_images', image);
    });

    try {
      await axiosClient.post('audits/lecturas/', formData, {
        headers: {
          'Content-Type': 'multipart/form-data', // We override the default content-type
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
    loading, error, handleSubmitReading
  };
};