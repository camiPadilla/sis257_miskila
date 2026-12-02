export function fechaHoraEnZonaHoraria(
  fecha: string,
  hora: string,
  zonaHoraria: string,
): Date | null {
  const fechaPartes = /^(\d{4})-(\d{2})-(\d{2})$/.exec(fecha);
  const horaPartes = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(hora);
  if (!fechaPartes || !horaPartes) return null;

  const [anio, mes, dia] = fechaPartes.slice(1).map(Number);
  const [horas, minutos] = horaPartes.slice(1).map(Number);
  const fechaComoUtc = Date.UTC(anio, mes - 1, dia, horas, minutos);
  if (new Date(fechaComoUtc).toISOString().slice(0, 16) !== `${fecha}T${hora}`) {
    return null;
  }

  const formato = new Intl.DateTimeFormat('en-US', {
    timeZone: zonaHoraria,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
  });
  let instante = fechaComoUtc;

  for (let intento = 0; intento < 3; intento += 1) {
    const partesLocales = formato.formatToParts(new Date(instante));
    const obtener = (tipo: string) => Number(partesLocales.find((parte) => parte.type === tipo)?.value);
    const localComoUtc = Date.UTC(
      obtener('year'),
      obtener('month') - 1,
      obtener('day'),
      obtener('hour'),
      obtener('minute'),
      obtener('second'),
    );
    const correccion = fechaComoUtc - localComoUtc;
    if (correccion === 0) return new Date(instante);
    instante += correccion;
  }

  return null;
}

export function fechaEnZonaHoraria(fecha: Date, zonaHoraria: string): string {
  const partes = new Intl.DateTimeFormat('en-US', {
    timeZone: zonaHoraria,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(fecha);
  const obtener = (tipo: string) => partes.find((parte) => parte.type === tipo)?.value ?? '';
  return `${obtener('year')}-${obtener('month')}-${obtener('day')}`;
}
