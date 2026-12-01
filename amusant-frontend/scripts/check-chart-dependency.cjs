try {
  require.resolve('echarts/core');
} catch (error) {
  console.error(
    'No se puede cargar Apache ECharts (' + error.code + ').\n' +
    'En amusant-frontend, ejecuta npm ci para instalar las dependencias del proyecto.\n' +
    'Después vuelve a ejecutar el comando de npm.'
  );
  process.exitCode = 1;
}
