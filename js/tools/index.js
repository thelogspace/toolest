// Which module implements each tool. Tool code loads on demand (and in idle time after start-up), so the
// start-up does not parse every tool. Checked at load: a module that exports a tool not listed here logs an error.
export const WHERE = {
  chronos: '01.01 01.02 01.03 01.04 01.05 01.06 01.07 01.08 01.09 01.10 01.11 01.12 01.13',
  metric: '02.01 02.02 02.03 02.06 02.10 02.11',
  pulse: '03.02 03.03 03.04 03.05 03.06 03.08 03.10 03.11',
  logic: '04.01 04.03 04.06 04.07 04.08 04.09 04.10 04.11 04.12',
  optic: 'x05.01 05.02 05.03 x05.04 05.05 x05.06 05.07 x05.08 exif 05.10 05.11',
  chaos: 'x06.01 06.02 x06.03 06.04 06.05 06.06 06.07 06.08 x06.09 06.10 06.11 06.12',
  system: '07.04 07.07 07.08 07.09 x07.10 07.11 07.12',
  script: '08.01 08.02 08.04 08.05 x08.08 08.11 08.12',
  terra: 'x09.01 09.02 09.03 x09.04 x09.05 09.06 09.07 09.08 09.09 09.10 09.12 02.09',
  lab: '10.01 10.02 10.03 10.04 10.05 10.06 10.07 10.08 10.09 10.11 10.12',
  cosmos: 'hijri 11.01 11.04 11.05 11.06 11.07 11.08 11.09 11.10 11.12',
  stars: 'x11.02 11.03 11.11',
  sense: '02.05 02.08 02.12',
  extra: '01.14 07.13',
  orbit: 'x10.13',
  voyager: 'acal x12.01 12.02 12.03 12.04 12.05 12.06 12.07 x12.08 x12.09 12.10 12.11 12.12',
  arcade: '14.01 14.02 14.03',
  arcade2: '14.04 14.05 14.06',
  hubs: '06.01 05.06 12.08 05.04 07.10 06.09 qhist 08.08 06.03 05.01 05.08 09.01 09.04 09.05 12.01 11.02 12.09 10.13 13.14 04.13',
  paper: 'pdfscan pdfimg pdfjoin pdfpages',
  tech: 'elec tscale tmass',
  count: '13.01 13.13',
  forge: '13.02 13.03 13.04 checklist shopping 13.05 13.06 13.07 jsonfmt csvjson 13.08 13.09 13.10 13.11 13.12',
};
export const MODULE_OF = Object.fromEntries(Object.entries(WHERE).flatMap(([m, s]) => s.split(' ').map(id => [id, m])));
