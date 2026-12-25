import { packager } from '@electron/packager';
const [platform = 'win32'] = process.argv.slice(2);
console.log(await packager({ dir: '.', out: 'dist', overwrite: true, platform, arch: 'x64', asar: true, prune: true, icon: 'src/icon.ico', name: 'Drizzle', ignore: [/^\/dist/, /^\/test/, /^\/tools/, /^\/node_modules/],
  win32metadata: { CompanyName: 'Drizzle', FileDescription: 'Drizzle', ProductName: 'Drizzle' }, download: { cacheRoot: '/tmp/ecache' } }));
