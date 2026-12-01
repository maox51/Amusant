import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import axiosClient from '../../../api/axiosClient';
import { apiError } from '../../../api/apiError';

export const meterFields = [
  { id: 'coin_in', label: 'Coin In (Introducido)' },
  { id: 'coin_out', label: 'Coin Out (Pagado)' },
  { id: 'jackpot', label: 'Jackpot (Premio Mayor)' },
] as const;

type Counter = typeof meterFields[number]['id'];
interface Suggestion {
  status: 'suggested' | 'unclear' | 'missing' | 'conflict';
  value: string | null;
  evidence: { photo: number; label: string; text: string }[];
}
type Suggestions = Record<Counter, Suggestion>;

export function useCaptureReading(machineId: number, onSuccess: () => void) {
  const [values, setValues] = useState({ coin_in: '', coin_out: '', jackpot: '' });
  const [images, setImages] = useState<File[]>([]);
  const [suggestions, setSuggestions] = useState<Suggestions | null>(null);
  const [applied, setApplied] = useState<Partial<Record<Counter, string>>>({});
  const [reviewed, setReviewed] = useState(false);
  const [loading, setLoading] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [analysisError, setAnalysisError] = useState('');
  const [error, setError] = useState('');
  const analysis = useRef<AbortController | null>(null);

  useEffect(() => () => analysis.current?.abort(), [machineId]);

  const busy = loading || analyzing;

  function replaceImages(next: File[]) {
    setImages(next);
    setSuggestions(null);
    setAnalysisError('');
    setError('');
    setReviewed(false);
    setValues((current) => {
      const nextValues = { ...current };
      for (const { id } of meterFields) {
        if (current[id] === applied[id]) nextValues[id] = '';
      }
      return nextValues;
    });
    setApplied({});
  }

  function addImages(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? []);
    event.target.value = '';
    if (!files.length || busy) return;
    const next = [...images, ...files];
    if (next.length > 4 || next.some((file) => file.size > 10 * 1024 * 1024)
        || next.reduce((size, file) => size + file.size, 0) > 24 * 1024 * 1024) {
      setAnalysisError('Adjunta hasta cuatro fotos, de 10 MB cada una y 24 MB en total.');
      return;
    }
    replaceImages(next);
  }

  function removeImage(index: number) {
    if (!busy) replaceImages(images.filter((_, position) => position !== index));
  }

  function imageFormData() {
    const form = new FormData();
    form.append('maquina', String(machineId));
    images.forEach((image) => form.append('uploaded_images', image));
    return form;
  }

  async function analyze() {
    if (busy || !images.length || analysis.current) return;
    const controller = new AbortController();
    analysis.current = controller;
    setAnalyzing(true);
    setAnalysisError('');
    setSuggestions(null);
    try {
      const { data } = await axiosClient.post<{ counters: Suggestions }>(
        'audits/lecturas/extract-meters/', imageFormData(),
        { signal: controller.signal, headers: { 'Content-Type': 'multipart/form-data' } },
      );
      if (!controller.signal.aborted) setSuggestions(data.counters);
    } catch (failure) {
      if (!controller.signal.aborted) setAnalysisError(apiError(failure, 'No se pudieron leer las fotos. Puedes ingresar los valores manualmente.'));
    } finally {
      analysis.current = null;
      if (!controller.signal.aborted) setAnalyzing(false);
    }
  }

  function editCounter(counter: Counter, value: string) {
    setValues((current) => ({ ...current, [counter]: value }));
    setReviewed(false);
    setError('');
  }

  function useSuggestion(counter: Counter) {
    const value = suggestions?.[counter].value;
    if (value == null || busy) return;
    editCounter(counter, value);
    setApplied((current) => ({ ...current, [counter]: value }));
  }

  const needsReview = meterFields.some(({ id }) => applied[id] !== undefined);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    if (needsReview && !reviewed) {
      setError('Coteja los tres contadores con las fotos y confirma la revisión.');
      return;
    }
    const notes = String(new FormData(event.currentTarget).get('observaciones') ?? '').trim();
    const form = imageFormData();
    for (const { id } of meterFields) form.append(id, values[id]);
    if (notes) form.append('observaciones', notes);
    if (reviewed) form.append('contadores_revisados', 'true');

    setLoading(true);
    setError('');
    try {
      await axiosClient.post('audits/lecturas/', form, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      onSuccess();
    } catch (failure) {
      setError(apiError(failure, 'No se pudo guardar la lectura.'));
    } finally {
      setLoading(false);
    }
  }

  return { values, editCounter, images, addImages, removeImage, suggestions, useSuggestion,
    reviewed, setReviewed, needsReview, loading, analyzing, busy, analysisError, analyze, error, submit };
}
