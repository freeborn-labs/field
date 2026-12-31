import { execFileSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, rmSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const pkg = JSON.parse(readFileSync('package.json', 'utf8'));
const directory = mkdtempSync(join(tmpdir(), 'field-consumer-'));
const run = (command, args) => execFileSync(command, args, { cwd: directory, stdio: 'inherit' });
const write = (path, content) => writeFileSync(join(directory, path), content);
try {
  const archive = resolve(process.argv[2] ?? 'freeborn-labs-field-' + pkg.version + '.tgz');
  write(
    'package.json',
    JSON.stringify({
      private: true,
      type: 'module',
      dependencies: {
        [pkg.name]: 'file:' + archive,
        ...Object.fromEntries(
          ['svelte', 'vite', '@sveltejs/vite-plugin-svelte', 'typescript'].map((key) => [
            key,
            pkg.devDependencies[key],
          ]),
        ),
      },
    }),
  );
  write(
    'vite.config.js',
    `import {svelte} from '@sveltejs/vite-plugin-svelte';
    export default {plugins:[svelte()]};`,
  );
  write('index.html', '<script type="module" src="/main.js"></script>');
  write(
    'main.js',
    `import {mount} from 'svelte';
    import App from './App.svelte';
    mount(App,{target:document.body});`,
  );
  write(
    'App.svelte',
    `<script>
    import '@freeborn-labs/field/field.css';
    import tokens from '@freeborn-labs/field/tokens.json';
    import * as field from '@freeborn-labs/field';
    let theme = $state('Daylight');
  </script>
  <field.FieldSuperellipse power={5}>FL</field.FieldSuperellipse>
  <field.FieldButton superellipse>Save</field.FieldButton>
  <field.FieldSwitch label="Alerts"/>
  <field.FieldCheckbox label="Share" variant="circle"/>
  <div data-field-theme={theme}>
    <field.FieldThemeSwitcher bind:value={theme}/>
    <field.FieldCoverLight src="/cover.webp" preset={theme}/>
  </div>
  <field.FieldSearch label="Issues"/>
  <field.FieldSelect label="Priority" items={['High','Low']} value="High"/>
  <field.FieldBadge label="High" tone="red"/>
  <field.FieldAvatar name="Sam Park"/>
  <field.FieldSidebar label="Media"><field.FieldNavItem label="Overview" active /><field.FieldSwitch label="Loop" /></field.FieldSidebar>
  <field.FieldSegmentedToggle label="Mode" items={[{value:'a',label:'A'},{value:'b',label:'B'}]} value="a" />
  <field.FieldVideo label="YouTube" src="https://youtu.be/M7lc1UVf-VE" />
  <field.FieldVideo label="Cloud Drift" src="/cloud-drift.webm" progress={{trackStyle:"tapered"}} buttons={{hover:false,superellipse:5}} theme="Sync" hoverColor="Ocean" />
  <field.FieldDialog title="Details">Issue details</field.FieldDialog>
  <field.FieldToast message="Saved"/>
  <field.FieldChips label="Tags" items={['Web']}/>
  <field.FieldRange label="Seek" value={40}/>
  <field.FieldSlider label="Completion" value={40} fullWidth/>
  <field.FieldText label="Project"/>
  <field.FieldProgress label="Loading" value={40}/>
  <field.FieldTabs label="View" items={['List','Grid']} value="List"/>
  <field.FieldMark name={field.shapes[0].name} hover/>
  <p>{tokens.colors.ink}</p>`,
  );
  write(
    'types.ts',
    `import type {ComponentProps} from 'svelte';
    import {FieldMark} from '@freeborn-labs/field';
    type Mark = ComponentProps<typeof FieldMark>;
    const valid:Mark = {name:'Bloom', hover:true};
    // @ts-expect-error shapes are a closed set
    const invalid:Mark = {name:'Unknown'};`,
  );
  write(
    'tsconfig.json',
    JSON.stringify({
      compilerOptions: {
        strict: true,
        module: 'ESNext',
        moduleResolution: 'bundler',
        target: 'ES2022',
        allowArbitraryExtensions: true,
        noEmit: true,
      },
      include: ['types.ts'],
    }),
  );
  run('npm', ['install', '--no-audit', '--no-fund', '--ignore-scripts']);
  run('node_modules/.bin/tsc', []);
  run('node_modules/.bin/vite', ['build']);
} finally {
  rmSync(directory, { recursive: true, force: true });
}
