<script lang="ts">
  import FlowControls from './FlowControls.svelte';
  import { waves, type Wave } from './progressFlow.js';
  import FieldVideoTheme from './FieldVideoTheme.svelte';
  import { youtubeSource } from './youtube.js';
  import { onMount } from 'svelte';
  import {
    PanelLeft,
    Video,
    MousePointer2,
    ToggleRight,
    PanelsTopLeft,
    SquareCheck,
    TextCursorInput,
    Tags,
    SlidersHorizontal,
    Waves,
    Palette,
    Flower,
    Squircle,
    Search,
    CircleUserRound,
    ListFilter,
    Tag,
    MessageSquare,
    Bell,
    Compass,
    ToggleLeft,
    Inbox,
    Folder,
    List,
    LayoutGrid,
    Columns2,
    Copy,
    RotateCcw,
    Info,
  } from '@lucide/svelte';
  import {
    FieldSidebar,
    FieldVideo,
    FieldThemeSwitcher,
    FreebornColorPicker,
    ChatBubble,
    type ColorSeed,
    type HarshIntensity,
    type FieldTheme,
    type VideoTheme,
    FieldSearch,
    FieldAvatar,
    FieldSelect,
    FieldBadge,
    FieldNavItem,
    FieldInfo,
    type InfoPosition,
    FieldSegmentedToggle,
    type SegmentedToggleItem,
    FieldDialog,
    FieldToast,
    FieldToastStack,
    type ToastItem,
    toastPositions,
    FieldButton,
    FieldCheckbox,
    FieldChips,
    FieldMark,
    FieldSuperellipse,
    FieldProgress,
    FieldSlider,
    FieldSwitch,
    FieldTabs,
    FieldText,
    shapes,
  } from './index';

  const choices = [
    ['Button', MousePointer2, 'Trigger an action. Use Quiet for a secondary action.'],
    ['Switch', ToggleRight, 'Apply a setting immediately.'],
    ['Checkbox', SquareCheck, 'Include an option when a form is submitted.'],
    ['Text', TextCursorInput, 'Collect a short answer and show the character limit.'],
    ['Chips', Tags, 'Combine filters. Select a chip again to remove it.'],
    ['Slider', SlidersHorizontal, 'Adjust a percentage by dragging or using the arrow keys.'],
    [
      'Sidebar',
      PanelLeft,
      'Group controls beside your content. Collapse the sidebar to give the player more space.',
    ],
    [
      'Video',
      Video,
      'Try Cloud Drift with sound. Open player settings for speed, captions and Stats for nerds.',
    ],
    ['Tabs', PanelsTopLeft, 'Switch views while the wave follows your selection.'],
    ['Progress', Waves, 'Show how much of a task is complete.'],
    [
      'Theme switcher',
      Palette,
      'Follow your system appearance or choose a preset. Optionally match the cover.',
    ],
    [
      'Color picker',
      SlidersHorizontal,
      'Pick an OKLCH accent or harsh surface tint with live gamut clamping and contrast math.',
    ],
    ['Mark', Flower, 'Pair a shape with a label so status stays clear without color.'],
    ['Superellipse', Squircle, 'Frame an icon or initials. A higher exponent squares the corners.'],
    ['Select', ListFilter, 'Pick one value from a short list.'],
    ['Search', Search, 'Find an issue by title. Clear the query to see every result.'],
    ['Badge', Tag, 'Use color and a label together to communicate priority.'],
    ['Avatar', CircleUserRound, 'Show initials when a profile photo is unavailable.'],
    [
      'Dialog',
      MessageSquare,
      'Show a confirmation or a form. Try Add issue in the Workspace example.',
    ],
    ['Toast', Bell, 'Confirm a change and offer a way to undo it.'],
    ['Nav item', Compass, 'Highlight the current destination inside a sidebar or navigation list.'],
    ['Info', Info, 'Reveal concise context on hover or keyboard focus.'],
    [
      'Chat bubble',
      MessageSquare,
      'Group incoming, outgoing, and system messages with smart corner tucking.',
    ],
    [
      'Segmented toggle',
      ToggleLeft,
      'Switch between compact options with a sliding circular indicator.',
    ],
  ] as const;
  let current = $state.raw<(typeof choices)[number]>(choices[0]);
  const selected = $derived(current[0]);
  const periods = ['Day', 'Week', 'Month'];
  const filters = ['Design', 'Code', 'Docs'];
  const layouts = ['Single', 'Separate', 'Folder'] as const;
  const placements = toastPositions.map(
    (key) => key[0].toUpperCase() + key.slice(1).replace('-', ' '),
  );
  const durationTimes = { Off: 0, '2 seconds': 2000, '4 seconds': 4000, '8 seconds': 8000 };
  const durations = Object.keys(durationTimes) as (keyof typeof durationTimes)[];
  const slides = ['Off', 'Quick', 'Standard', 'Slow'] as const;
  const slideTimes = { Off: 0, Quick: 160, Standard: 300, Slow: 600 };
  const videoOptions = [
    ['backgroundPlayback', 'Background playback'],
    ['showStats', 'Stats for nerds'],
    ['showSpeed', 'Speed'],
    ['showVolume', 'Volume'],
    ['showTimeline', 'Timeline'],
    ['showBuffer', 'Show preload'],
    ['showTime', 'Time'],
    ['showFullscreen', 'Fullscreen'],
    ['showPip', 'Picture-in-picture'],
  ] as const;
  const defaults = () => ({
    preset: 'System' as FieldTheme,
    compactTheme: false,
    collapsed: false,
    loop: true,
    paused: true,
    portrait: false,
    showStats: true,
    backgroundPlayback: true,
    youtubeInput: '',
    youtubeLoop: false,
    youtubePrivate: true,
    youtubeField: true,
    youtubeUrl: '',
    youtubeError: false,
    useProgress: false,
    motionDuration: 260,
    buttonSize: 44,
    buttonCurved: false,
    buttonPower: 4,
    buttonCenter: true,
    buttonHover: true,
    buttonScale: 1.08,
    buttonDuration: 180,
    videoTheme: 'Sync' as VideoTheme,
    surroundingTheme: 'System' as FieldTheme,
    hoverColor: 'Theme',
    showTimeline: true,
    showBuffer: true,
    showSpeed: true,
    showTime: true,
    showFullscreen: true,
    showVolume: true,
    showPip: true,
    hideDelay: 2400,
    crop: false,
    fade: true,
    sync: false,
    circle: false,
    query: '',
    member: 'Mika Chen',
    priority: 'Medium' as keyof typeof tones,
    open: false,
    confirmed: false,
    placement: placements[0],
    duration: durations[0],
    slide: 'Standard' as keyof typeof slideTimes,
    replay: 0,
    layout: 'Single' as (typeof layouts)[number],
    notices: [] as ToastItem[],
    changes: 0,
    quiet: false,
    curved: false,
    separate: false,
    size: 96,
    on: { enabled: true, power: 5 },
    off: { enabled: true, power: 2.5 },
    power: 4,
    disabled: false,
    checked: true,
    include: false,
    title: 'Summer meadow',
    tags: ['Design'],
    completion: 40,
    fullWidth: true,
    period: 'Week',
    flowSpeed: 1.25,
    wavelength: 148,
    amplitude: 6,
    progress: 40,
    animated: false,
    progressSpeed: 1,
    progressDot: false,
    marker: 'Dot' as 'Dot' | 'Line',
    dotSize: 14,
    lineHeight: 32,
    lineWidth: 6,
    before: { ...waves.Wave } as Wave,
    after: { ...waves.Flat } as Wave,
    matched: false,
    thickness: 6,
    reverse: false,
    shape: 0,
    hover: true,
    count: 0,
    navActive: 'inbox' as 'inbox' | 'projects' | 'alerts',
    navBadge: true,
    infoPosition: 'right' as InfoPosition,
    infoText: 'Changes sync across connected devices automatically.',
    viewMode: 'list' as 'list' | 'grid' | 'board',
    segmentSize: 40,
    segmentSurface: false,
    segmentLabels: false,
    pickerMode: 'normal' as 'normal' | 'harsh',
    pickerValue: null as ColorSeed | null,
    pickerIntensity: 'harsh' as HarshIntensity,
  });
  let demo = $state(defaults());

  let localPreview = $state('');
  onMount(() => {
    if (location.hostname === '127.0.0.1' || location.hostname === '[::1]') {
      const target = new URL(location.pathname, location.origin);
      target.hostname = 'localhost';
      target.searchParams.set('preview', 'video');
      localPreview = target.href;
    }
    const preview = new URLSearchParams(location.search).get('preview');
    if (preview === 'theme') {
      current = choices.find(([name]) => name === 'Theme switcher')!;
      demo.compactTheme = true;
    } else if (preview === 'superellipse' || preview === 'switch') {
      const name = preview === 'switch' ? 'Switch' : 'Superellipse';
      current = choices.find(([label]) => label === name)!;
      demo.curved = true;
      demo.separate = true;
    } else if (preview === 'sidebar' || preview === 'video') {
      current = choices.find(([name]) => name.toLowerCase() === preview)!;
      if (preview === 'video' && location.hostname === 'localhost') {
        const link = new URLSearchParams(location.search).get('youtube');
        if (link && youtubeSource(link)) {
          demo.youtubeInput = link;
          applyYoutube();
        }
      }
    } else if (preview === 'folder') {
      current = choices.find(([name]) => name === 'Toast')!;
      demo.layout = 'Folder';
      demo.placement = 'Top right';
      demo.slide = 'Slow';
      notify(3);
    } else if (preview === 'tabs') {
      current = choices.find(([name]) => name === 'Tabs')!;
    } else if (preview === 'nav' || preview === 'nav-item') {
      current = choices.find(([name]) => name === 'Nav item')!;
    } else if (preview === 'info') {
      current = choices.find(([name]) => name === 'Info')!;
    } else if (preview === 'segmented' || preview === 'segmented-toggle') {
      current = choices.find(([name]) => name === 'Segmented toggle')!;
    } else if (preview === 'color-picker' || preview === 'color') {
      current = choices.find(([name]) => name === 'Color picker')!;
    } else if (preview === 'completion') {
      current = choices.find(([name]) => name === 'Slider')!;
    } else if (preview === 'progress' || preview === 'tapered') {
      if (preview === 'tapered') {
        demo.after = { ...waves['Tapered wave'] };
        demo.progressDot = true;
      }
      current = choices.find(([name]) => name === 'Progress')!;
      demo.animated = true;
    }
  });
  function loadYoutube(event: SubmitEvent) {
    event.preventDefault();
    applyYoutube();
  }
  function applyYoutube() {
    const link = youtubeSource(demo.youtubeInput);
    demo.youtubeError = !link;
    if (!link) return;
    demo.youtubePrivate = true;
    demo.youtubeUrl = 'https://youtu.be/' + link.id + (link.start ? '?t=' + link.start : '');
  }
  const playerButtons = $derived({
    size: demo.buttonSize,
    superellipse: demo.buttonCurved ? demo.buttonPower : false,
    center: demo.buttonCenter,
    hover: demo.buttonHover,

    hoverScale: demo.buttonScale,
    duration: demo.buttonDuration,
  });
  const flow = $derived({
    before: demo.before,
    ...(demo.matched ? {} : { after: demo.after }),
    thickness: demo.thickness,
    reverse: demo.reverse,
  });
  const markerOptions = $derived(
    demo.marker === 'Line'
      ? { marker: 'line' as const, lineWidth: demo.lineWidth, lineHeight: demo.lineHeight }
      : { marker: 'dot' as const, dotSize: demo.dotSize },
  );
  const markerCode = $derived(
    demo.marker === 'Line'
      ? `marker="line" lineWidth={${demo.lineWidth}} lineHeight={${demo.lineHeight}}`
      : `dotSize={${demo.dotSize}}`,
  );
  const playerProgress = $derived(
    demo.useProgress
      ? { flow, animated: demo.animated, flowSpeed: demo.progressSpeed, ...markerOptions }
      : false,
  );
  const position = $derived(toastPositions[placements.indexOf(demo.placement)]);
  const duration = $derived(durationTimes[demo.duration]);
  const animationDuration = $derived(slideTimes[demo.slide]);
  const stackLayout = $derived(demo.layout === 'Folder' ? 'folder' : 'separate');
  function notify(count = 1) {
    if (demo.layout === 'Single') {
      demo.confirmed = true;
      demo.replay++;
      demo.open = true;
      return;
    }
    for (let i = 0; i < count; i++) {
      const id = ++demo.replay;
      demo.changes++;
      demo.notices.unshift({
        id,
        message: 'Issue FLD-' + (100 + id) + ' saved',
        action: 'Undo',
        onaction: () => demo.changes--,
      });
    }
  }
  let copied = $state('');
  let copiedCode = $state('');
  const shape = $derived(shapes[demo.shape].name);
  const priorities = ['High', 'Medium', 'Low'] as const;
  const tones = { High: 'red', Medium: 'gold', Low: 'green' } as const;
  const navItems = [
    { id: 'inbox', label: 'Inbox', icon: Inbox, badge: 12 },
    { id: 'projects', label: 'Projects', icon: Folder, badge: undefined },
    { id: 'alerts', label: 'Alerts', icon: Bell, badge: 'New' },
  ] as const;
  const segmentItems: readonly SegmentedToggleItem<'list' | 'grid' | 'board'>[] = [
    { value: 'list', label: 'List', icon: List },
    { value: 'grid', label: 'Grid', icon: LayoutGrid },
    { value: 'board', label: 'Board', icon: Columns2 },
  ];
  const matches = $derived(
    ['Refine the focus ring', 'Tune page transitions', 'Build the color picker'].filter((text) =>
      text.toLowerCase().includes(demo.query.trim().toLowerCase()),
    ),
  );
  const canCurve = $derived(
    [
      'Button',
      'Switch',
      'Checkbox',
      'Text',
      'Chips',
      'Slider',
      'Avatar',
      'Nav item',
      'Info',
    ].includes(selected),
  );
  const canDisable = $derived(
    (canCurve && selected !== 'Avatar' && selected !== 'Info') ||
      selected === 'Search' ||
      selected === 'Select' ||
      selected === 'Segmented toggle',
  );
  const disabled = $derived(demo.disabled ? ' disabled' : '');

  const standalone = $derived(selected === 'Superellipse');
  const stateful = $derived(standalone || ['Switch', 'Checkbox', 'Chips'].includes(selected));
  const superellipse = $derived(demo.curved ? demo.power : false);
  const split = $derived(stateful && demo.separate && (standalone || demo.curved));
  const corners = $derived<{ on: number | false; off: number | false }>({
    on: demo.on.enabled ? demo.on.power : false,
    off: demo.off.enabled ? demo.off.power : false,
  });
  const toggleShape = $derived(split ? corners : superellipse);
  const curveProp = $derived(
    split
      ? ` superellipse={{ on: ${corners.on}, off: ${corners.off} }}`
      : demo.curved
        ? ` superellipse={${demo.power}}`
        : '',
  );
  const previewPower = $derived(
    split ? (demo.checked ? corners.on : corners.off) || 2 : demo.power,
  );
  function example() {
    const json = (v: unknown) => JSON.stringify(v).replaceAll('<', '\\u003c');
    switch (selected) {
      case 'Theme switcher':
        return [
          `let theme = $state<FieldTheme>('${demo.preset}');`,
          `<div data-field-theme={theme}>\n  <FieldThemeSwitcher${demo.compactTheme ? ' compact' : ''} bind:value={theme} />\n</div>`,
        ];
      case 'Search':
        return [
          `let value = $state(${json(demo.query)});`,
          `<FieldSearch label="Search titles" bind:value${disabled} />`,
        ];
      case 'Select':
        return [
          `let value = $state<string>(${json(demo.priority)});`,
          `<FieldSelect label="Priority" items={${json(priorities)}} bind:value${disabled} />`,
        ];
      case 'Badge':
        return ['', `<FieldBadge label="${demo.priority}" tone="${tones[demo.priority]}" />`];
      case 'Avatar':
        return ['', `<FieldAvatar name={${json(demo.member)}} size={64}${curveProp} />`];
      case 'Sidebar':
        return [
          `let collapsed = $state(${demo.collapsed});\n  let loop = $state(${demo.loop});\n  let paused = $state(true);`,
          `<div style="display:flex; gap:16px; flex-wrap:wrap">\n  <FieldSidebar label="Playback" width="192px" bind:collapsed>\n    <FieldSwitch label="Playing" bind:checked={() => !paused, (playing) => paused = !playing} />\n    <FieldSwitch label="Loop" bind:checked={loop} />\n    {#snippet footer()}<FieldAvatar name="Mika Chen" /> Mika Chen{/snippet}\n  </FieldSidebar>\n  <div style="flex:1 1 300px; min-width:0">\n    <FieldVideo label="Cloud Drift" src="/cloud-drift.webm" poster="/cloud-drift.jpg" {loop} bind:paused>\n      <track kind="captions" label="English" srclang="en" src="/cloud-drift.vtt" />\n    </FieldVideo>\n  </div>\n</div>`,
        ];
      case 'Video':
        if (demo.youtubeUrl && !demo.youtubeField)
          return [
            '',
            `<FieldVideo label="YouTube video" src="${demo.youtubeUrl}"${demo.youtubePrivate ? '' : ' youtubePrivacyEnhanced={false}'}${demo.youtubeLoop ? ' loop' : ''}${demo.portrait ? ' aspect="9 / 16"' : ''}${curveProp} />`,
          ];
        return [
          '',
          `${demo.videoTheme === 'Sync' ? `<div data-field-theme="${demo.surroundingTheme}">\n  ` : ''}<FieldVideo ${demo.youtubeUrl ? `label="YouTube video" src="${demo.youtubeUrl}" youtubeControls="field"${demo.youtubePrivate ? '' : ' youtubePrivacyEnhanced={false}'}` : 'label="Cloud Drift" src="/cloud-drift.webm" poster="/cloud-drift.jpg"'} theme="${demo.videoTheme}" hoverColor="${demo.hoverColor}"${(demo.youtubeUrl ? demo.youtubeLoop : demo.loop) ? ' loop' : ''}${demo.portrait ? ' aspect="9 / 16"' : ''}${!demo.youtubeUrl && demo.crop ? ' fit="cover"' : ''}${curveProp}${videoOptions
            .filter(([key]) => !demo[key])
            .map(([key]) => ' ' + key + '={false}')
            .join(
              '',
            )} hideDelay={${demo.hideDelay}} motionDuration={${demo.motionDuration}}\n  buttons={${json(playerButtons)}}${playerProgress ? `\n  progress={${json(playerProgress)}}` : ''}${demo.youtubeUrl ? ' />' : '>\n  <track kind="captions" label="English" srclang="en" src="/cloud-drift.vtt" />\n</FieldVideo>'}${demo.videoTheme === 'Sync' ? '\n</div>' : ''}`,
        ];
      case 'Dialog':
        return [
          'let open = $state(false);',
          `<button onclick={() => open = true}>Open dialog</button>\n<FieldDialog title="Archive issue?" bind:open>\n  <button onclick={() => open = false}>Cancel</button>\n</FieldDialog>`,
        ];
      case 'Toast':
        if (demo.layout !== 'Single')
          return [
            'let items = $state<ToastItem[]>([]);\n  let id = 0;',
            `<button onclick={() => items.unshift({ id: ++id, message: "Issue saved" })}>Show notification</button>\n<FieldToastStack bind:items layout="${stackLayout}"\n  position="${position}" duration={${duration}}${curveProp}\n  ${animationDuration ? `animationDuration={${animationDuration}}` : 'animation="none"'} />`,
          ];
        return [
          'let open = $state(false);',
          `<button onclick={() => open = true}>Show notification</button>\n<FieldToast message="Issue saved" bind:open\n  position="${position}" duration={${duration}}${curveProp}\n  ${animationDuration ? `animationDuration={${animationDuration}}` : 'animation="none"'} />`,
        ];
      case 'Button':
        return [
          'let count = $state(0);',
          `<FieldButton${demo.quiet ? ' variant="quiet"' : ''}${curveProp}${disabled} onclick={() => count++}>Save changes</FieldButton>\n<p>Saved · {count}</p>`,
        ];
      case 'Switch':
        return [
          `let checked = $state(${demo.checked});`,
          `<FieldSwitch label="Notifications" bind:checked${curveProp}${disabled} />`,
        ];
      case 'Checkbox':
        return [
          `let checked = $state(${demo.include});`,
          `<FieldCheckbox label="Include notes"${demo.circle ? ' variant="circle"' : ''} bind:checked${curveProp}${disabled} />`,
        ];
      case 'Text':
        return [
          `let value = $state(${json(demo.title)});`,
          `<FieldText label="Project name" maxlength={32} bind:value${curveProp}${disabled} />`,
        ];
      case 'Chips':
        return [
          `let value = $state<string[]>(${json(demo.tags)});`,
          `<FieldChips label="Filter by topic" items={${json(filters)}} bind:value${curveProp}${disabled} />`,
        ];
      case 'Slider':
        return [
          `let value = $state(${demo.completion});`,
          `<FieldSlider label="Completion" bind:value${demo.fullWidth ? ' fullWidth' : ''}${curveProp}${disabled} />`,
        ];
      case 'Tabs':
        return [
          `let value = $state(${json(demo.period)});`,
          `<FieldTabs label="Period" items={${json(periods)}} flowSpeed={${demo.flowSpeed}} wavelength={${demo.wavelength}} amplitude={${demo.amplitude}} bind:value />`,
        ];
      case 'Progress':
        return [
          demo.progressDot ? `let value = $state(${demo.progress});` : '',
          `<FieldProgress label="Uploading" ${demo.progressDot ? `bind:value dot ${markerCode}` : `value={${demo.progress}}`} flow={${json(flow)}}${demo.animated ? ` animated flowSpeed={${demo.progressSpeed}}` : ''} />`,
        ];
      case 'Superellipse':
        return [
          split ? `let checked = $state(${demo.checked});` : '',
          `${split ? '<FieldSwitch label="Toggled" bind:checked />\n' : ''}<FieldSuperellipse power={${split ? `checked ? ${corners.on || 2} : ${corners.off || 2}` : demo.power}} size={${demo.size}}>FL</FieldSuperellipse>`,
        ];
      case 'Mark':
        return [
          '',
          `<div style="width: 80px; height: 80px;">\n  <FieldMark name="${shape}"${demo.hover ? ' hover' : ''} />\n</div>\n<span>${shape}</span>`,
        ];
      case 'Nav item':
        return [
          `let active = $state(${json(demo.navActive)});`,
          `<nav aria-label="Workspace">\n  <FieldNavItem label="Inbox"${demo.navBadge ? ' badge={12}' : ''}${curveProp}${disabled} active={active === 'inbox'} onclick={() => active = 'inbox'} />\n  <FieldNavItem label="Projects"${curveProp}${disabled} active={active === 'projects'} onclick={() => active = 'projects'} />\n  <FieldNavItem label="Alerts"${demo.navBadge ? ' badge="New"' : ''}${curveProp}${disabled} active={active === 'alerts'} onclick={() => active = 'alerts'} />\n</nav>`,
        ];
      case 'Info':
        return [
          '',
          `<span>\n  Sync settings\n  <FieldInfo text={${json(demo.infoText)}} position="${demo.infoPosition}"${curveProp} />\n</span>`,
        ];
      case 'Chat bubble':
        return [
          '',
          `<ChatBubble direction="incoming" position="solo" sender="Home Pi 5" body="Connected over Weave." timestamp="10:31 AM" copyable />\n<ChatBubble direction="system" body="End-to-end encrypted · X25519-MLKEM768" />\n<ChatBubble direction="outgoing" position="first" body="Hover across grouped bubbles." timestamp="10:32 AM" copyable />\n<ChatBubble direction="outgoing" position="middle" body="Side timestamps fade in with zero shift." timestamp="10:32 AM" copyable />\n<ChatBubble direction="outgoing" position="last" body="And auto-delete works per message." timestamp="10:32 AM" badge="Direct · 10s" copyable />\n<ChatBubble direction="outgoing" position="solo" body="Offline retry example" status="failed" onRetry={() => {}} />`,
        ];
      case 'Segmented toggle':
        return [
          `let value = $state<'list' | 'grid' | 'board'>(${json(demo.viewMode)});\n  const items: SegmentedToggleItem<'list' | 'grid' | 'board'>[] = [\n    { value: 'list', label: 'List' },\n    { value: 'grid', label: 'Grid' },\n    { value: 'board', label: 'Board' },\n  ];`,
          `<FieldSegmentedToggle label="View layout" {items} size={${demo.segmentSize}}${demo.segmentSurface ? ' surface' : ''}${demo.segmentLabels ? ' showLabels' : ''} bind:value${disabled} />`,
        ];
      case 'Color picker':
        return [
          `let value = $state<ColorSeed | null>(null);${demo.pickerMode === 'harsh' ? `\n  let intensity = $state<HarshIntensity>('${demo.pickerIntensity}');` : ''}`,
          `<FreebornColorPicker mode="${demo.pickerMode}" bind:value${demo.pickerMode === 'harsh' ? ' bind:intensity' : ''} label="Accent color"${disabled} />`,
        ];
    }
  }
  const code = $derived.by(() => {
    const [state, markup] = example();
    const imports =
      selected === 'Sidebar'
        ? 'FieldSidebar, FieldSwitch, FieldAvatar, FieldVideo'
        : standalone && split
          ? 'FieldSuperellipse, FieldSwitch'
          : selected === 'Toast' && demo.layout !== 'Single'
            ? 'FieldToastStack, type ToastItem'
            : selected === 'Theme switcher'
              ? 'FieldThemeSwitcher, type FieldTheme'
              : selected === 'Nav item'
                ? 'FieldNavItem'
                : selected === 'Segmented toggle'
                  ? 'FieldSegmentedToggle, type SegmentedToggleItem'
                  : selected === 'Color picker'
                    ? 'FreebornColorPicker, type ColorSeed' +
                      (demo.pickerMode === 'harsh' ? ', type HarshIntensity' : '')
                    : 'Field' + selected;
    return `<script lang="ts">\n  import '@freeborn-labs/field/field.css';\n  import { ${imports} } from '@freeborn-labs/field';${state ? '\n  ' + state : ''}\n<\/script>\n\n${markup}`;
  });
  async function copy() {
    const snapshot = code;
    try {
      await navigator.clipboard.writeText(snapshot);
      copiedCode = snapshot;
      copied = 'Copied';
    } catch {
      copiedCode = snapshot;
      copied = 'Select code below';
    }
  }
</script>

{#snippet markerControls()}
  <div class="track-choice">
    Marker shape
    <FieldSelect label="Marker shape" items={['Dot', 'Line']} bind:value={demo.marker} />
  </div>
  {#if demo.marker === 'Line'}
    <FieldSlider
      fullWidth
      label="Line height"
      min={16}
      max={40}
      bind:value={demo.lineHeight}
      display={demo.lineHeight + ' px'}
    />
    <FieldSlider
      fullWidth
      label="Line thickness"
      min={2}
      max={12}
      bind:value={demo.lineWidth}
      display={demo.lineWidth + ' px'}
    />
  {:else}
    <FieldSlider
      fullWidth
      label="Dot size"
      min={8}
      max={28}
      bind:value={demo.dotSize}
      display={demo.dotSize + ' px'}
    />
  {/if}
{/snippet}

{#snippet flowControls()}
  <FlowControls
    bind:before={demo.before}
    bind:after={demo.after}
    bind:matched={demo.matched}
    bind:reverse={demo.reverse}
    bind:thickness={demo.thickness}
  />
{/snippet}

{#snippet speedSlider(key: 'flowSpeed' | 'progressSpeed')}
  <FieldSlider
    label="Flow speed"
    fullWidth
    min={0}
    max={3}
    step={0.05}
    bind:value={demo[key]}
    display={demo[key] === 0 ? 'Off' : demo[key] + '×'}
  />
{/snippet}

<div class="play">
  <div class="choices" role="group" aria-label="Components">
    {#each choices as [name, Icon], i}
      <FieldNavItem
        label={name}
        active={name === selected}
        onclick={() => {
          if (selected !== name) {
            current = choices[i];
            demo = defaults();
            copied = '';
          }
        }}
      >
        {#snippet icon()}<Icon size={18} />{/snippet}
      </FieldNavItem>
    {/each}
  </div>
  <div class={['panel', { 'progress-panel': selected === 'Progress' }]}>
    <div class="row">
      <h3>{selected}</h3>
      <button
        aria-label="Reset preview"
        onclick={() => {
          demo = defaults();
          copied = '';
        }}
      >
        <RotateCcw size={16} /> Reset
      </button>
    </div>
    <p>{current[2]}</p>
    {#if selected === 'Video'}
      <form class="source" onsubmit={loadYoutube}>
        <FieldText label="YouTube link" bind:value={demo.youtubeInput} />
        <FieldButton type="submit" disabled={!demo.youtubeInput.trim()}>Load video</FieldButton>
        {#if demo.youtubeUrl}
          <FieldButton
            variant="quiet"
            onclick={() => {
              demo.youtubeUrl = '';
              demo.youtubeInput = '';
              demo.youtubeError = false;
            }}
          >
            Back to Cloud Drift
          </FieldButton>
        {/if}
      </form>
      {#if demo.youtubeError}<p role="alert">Enter a YouTube link to a single video.</p>{/if}
      {#if demo.youtubeUrl}<div class="embed-actions">
          {#if localPreview}
            <a
              href={localPreview +
                '&youtube=' +
                encodeURIComponent(demo.youtubeUrl) +
                '#components'}
            >
              Retry on localhost
            </a>
          {/if}
          <FieldButton variant="quiet" onclick={() => (demo.youtubePrivate = !demo.youtubePrivate)}>
            {demo.youtubePrivate ? 'Try standard YouTube player' : 'Use privacy-enhanced player'}
          </FieldButton>
          <a href={demo.youtubeUrl} target="_blank" rel="noopener noreferrer"> Open on YouTube </a>
        </div>{/if}
    {/if}
    <div class={['stage', { cover: selected === 'Theme switcher' }]}>
      {#if selected === 'Sidebar'}
        <div class="cinema">
          <FieldSidebar label="Playback" width="192px" bind:collapsed={demo.collapsed}>
            <FieldSwitch
              label="Playing"
              bind:checked={() => !demo.paused, (playing) => (demo.paused = !playing)}
            />
            <FieldSwitch label="Loop" bind:checked={demo.loop} />
            {#snippet footer()}<div class="profile">
                <FieldAvatar name="Mika Chen" /> Mika Chen
              </div>{/snippet}
          </FieldSidebar>
          <div class="screen">
            <FieldVideo
              label="Cloud Drift"
              src="/cloud-drift.webm"
              poster="/cloud-drift.jpg"
              loop={demo.loop}
              bind:paused={demo.paused}
            >
              <track kind="captions" label="English" srclang="en" src="/cloud-drift.vtt" />
            </FieldVideo>
          </div>
        </div>
      {:else if selected === 'Video'}
        <div
          data-field-theme={demo.surroundingTheme}
          class={['player', { portrait: demo.portrait }]}
          style="background:transparent"
        >
          <FieldVideo
            label={demo.youtubeUrl ? 'YouTube video' : 'Cloud Drift'}
            src={demo.youtubeUrl || '/cloud-drift.webm'}
            poster="/cloud-drift.jpg"
            bind:youtubeControls={
              () => (demo.youtubeField ? 'field' : 'native'),
              (value) => (demo.youtubeField = value === 'field')
            }
            youtubePrivacyEnhanced={demo.youtubePrivate}
            loop={demo.youtubeUrl ? demo.youtubeLoop : demo.loop}
            aspect={demo.portrait ? '9 / 16' : '16 / 9'}
            fit={demo.crop ? 'cover' : 'contain'}
            {superellipse}
            hideDelay={demo.hideDelay}
            backgroundPlayback={demo.backgroundPlayback}
            motionDuration={demo.motionDuration}
            bind:theme={demo.videoTheme}
            bind:hoverColor={demo.hoverColor}
            buttons={playerButtons}
            progress={playerProgress}
            showStats={demo.showStats}
            showSpeed={demo.showSpeed}
            showVolume={demo.showVolume}
            showTimeline={demo.showTimeline}
            showBuffer={demo.showBuffer}
            showTime={demo.showTime}
            showFullscreen={demo.showFullscreen}
            showPip={demo.showPip}
            bind:paused={demo.paused}
          >
            <track kind="captions" label="English" srclang="en" src="/cloud-drift.vtt" />
          </FieldVideo>
        </div>
      {:else if selected === 'Theme switcher'}
        <div class="theme-demo" data-field-theme={demo.preset}>
          <div class="theme-body">
            <FieldThemeSwitcher compact={demo.compactTheme} bind:value={demo.preset} />
            <div class="row"><strong>Field issues</strong><FieldAvatar name="Mika Chen" /></div>
            <FieldProgress label="Release progress" value={65} />
            <FieldCheckbox label="Review cover artwork" bind:checked={demo.include} />
          </div>
        </div>
      {:else if selected === 'Search'}
        <FieldSearch label="Search titles" bind:value={demo.query} disabled={demo.disabled} />
        <div class="results" aria-live="polite">
          {#each matches as text}<small>{text}</small>{:else}<small>
              No matching titles
            </small>{/each}
        </div>
      {:else if selected === 'Select'}
        <FieldSelect
          label="Priority"
          items={priorities}
          bind:value={demo.priority}
          disabled={demo.disabled}
        />
        <FieldBadge label={demo.priority} tone={tones[demo.priority]} />
      {:else if selected === 'Badge'}
        <FieldBadge label={demo.priority} tone={tones[demo.priority]} />
      {:else if selected === 'Avatar'}
        <FieldAvatar name={demo.member} size={64} {superellipse} />
        <FieldText label="Display name" maxlength={40} bind:value={demo.member} />
      {:else if selected === 'Dialog'}
        <FieldButton onclick={() => (demo.open = true)}>Open dialog</FieldButton>
        {#if demo.confirmed}<small>Issue archived</small>{/if}
        <FieldDialog title="Archive issue?" bind:open={demo.open}>
          <p>You can restore it from the archive.</p>
          <div class="row">
            <FieldButton variant="quiet" onclick={() => (demo.open = false)}>Cancel</FieldButton>
            <FieldButton
              onclick={() => {
                demo.confirmed = true;
                demo.open = false;
              }}
            >
              Archive
            </FieldButton>
          </div>
        </FieldDialog>
      {:else if selected === 'Toast'}
        <div class="notice-actions">
          <FieldButton onclick={() => notify()}>Show notification</FieldButton>
          {#if demo.layout !== 'Single'}
            <FieldButton variant="quiet" onclick={() => notify(3)}>Show three</FieldButton>
          {/if}
        </div>
        {#if demo.layout === 'Single'}
          {#key demo.replay}
            <FieldToast
              {position}
              {duration}
              {animationDuration}
              {superellipse}
              animation={animationDuration ? 'slide' : 'none'}
              message="Issue saved"
              bind:open={demo.open}
              action="Undo"
              onaction={() => (demo.confirmed = false)}
            />
          {/key}
          <small>{demo.confirmed ? 'Saved' : 'No changes'}</small>
        {:else}
          <FieldToastStack
            bind:items={demo.notices}
            layout={stackLayout}
            {position}
            {duration}
            {animationDuration}
            {superellipse}
            animation={animationDuration ? 'slide' : 'none'}
          />
          <small>{demo.changes ? demo.changes + ' saved' : 'No changes'}</small>
        {/if}
      {:else if selected === 'Button'}
        <FieldButton
          {superellipse}
          disabled={demo.disabled}
          variant={demo.quiet ? 'quiet' : 'primary'}
          onclick={() => demo.count++}
        >
          Save changes
        </FieldButton>
        <small aria-live="polite">{demo.count ? 'Saved · ' + demo.count : 'Press to try'}</small>
      {:else if selected === 'Switch'}
        <FieldSwitch
          label="Notifications"
          bind:checked={demo.checked}
          superellipse={toggleShape}
          disabled={demo.disabled}
        />
        <small>Notifications {demo.checked ? 'on' : 'off'}</small>
      {:else if selected === 'Checkbox'}
        <FieldCheckbox
          label="Include notes"
          variant={demo.circle ? 'circle' : 'default'}
          bind:checked={demo.include}
          superellipse={toggleShape}
          disabled={demo.disabled}
        />
      {:else if selected === 'Text'}
        <FieldText
          label="Project name"
          maxlength={32}
          bind:value={demo.title}
          {superellipse}
          disabled={demo.disabled}
        />
      {:else if selected === 'Chips'}
        <FieldChips
          label="Filter by topic"
          items={filters}
          bind:value={demo.tags}
          superellipse={toggleShape}
          disabled={demo.disabled}
        />
        <small>{demo.tags.length ? demo.tags.length + ' selected' : 'All topics'}</small>
      {:else if selected === 'Slider'}
        <FieldSlider
          label="Completion"
          bind:value={demo.completion}
          fullWidth={demo.fullWidth}
          {superellipse}
          disabled={demo.disabled}
        />
      {:else if selected === 'Tabs'}
        <FieldTabs
          label="Period"
          items={periods}
          flowSpeed={demo.flowSpeed}
          wavelength={demo.wavelength}
          amplitude={demo.amplitude}
          bind:value={demo.period}
        />
        <small>Viewing this {demo.period.toLowerCase()}</small>
      {:else if selected === 'Progress'}
        <FieldProgress
          label="Uploading"
          bind:value={demo.progress}
          animated={demo.animated}
          dot={demo.progressDot}
          {...markerOptions}
          flowSpeed={demo.progressSpeed}
          {flow}
        />
      {:else if selected === 'Superellipse'}
        <FieldSuperellipse power={previewPower} size={demo.size}>FL</FieldSuperellipse>
      {:else if selected === 'Nav item'}
        <div class="nav-demo" role="group" aria-label="Example navigation">
          {#each navItems as item}
            <FieldNavItem
              label={item.label}
              active={demo.navActive === item.id}
              badge={demo.navBadge ? item.badge : undefined}
              disabled={demo.disabled}
              {superellipse}
              onclick={() => (demo.navActive = item.id)}
            >
              {#snippet icon()}<item.icon size={18} />{/snippet}
            </FieldNavItem>
          {/each}
        </div>
      {:else if selected === 'Info'}
        <span class="info-demo">
          Sync settings
          <FieldInfo text={demo.infoText} position={demo.infoPosition} {superellipse} />
        </span>
      {:else if selected === 'Chat bubble'}
        <div class="chat-demo" style="width:100%; max-width:460px;">
          <ChatBubble
            direction="incoming"
            position="solo"
            sender="Home Pi 5"
            body="Connected over Weave."
            timestamp="10:31 AM"
            copyable
          />
          <ChatBubble direction="system" body="End-to-end encrypted · X25519-MLKEM768" />
          <ChatBubble
            direction="outgoing"
            position="first"
            body="Hover across grouped bubbles."
            timestamp="10:32 AM"
            copyable
          />
          <ChatBubble
            direction="outgoing"
            position="middle"
            body="Side timestamps fade in with zero shift."
            timestamp="10:32 AM"
            copyable
          />
          <ChatBubble
            direction="outgoing"
            position="last"
            body="And auto-delete works per message."
            timestamp="10:32 AM"
            badge="Direct · 10s"
            copyable
          />
          <ChatBubble
            direction="outgoing"
            position="solo"
            body="Offline retry example"
            status="failed"
            onRetry={() => {}}
          />
        </div>
      {:else if selected === 'Segmented toggle'}
        <FieldSegmentedToggle
          label="View layout"
          items={segmentItems}
          size={demo.segmentSize}
          surface={demo.segmentSurface}
          showLabels={demo.segmentLabels}
          disabled={demo.disabled}
          bind:value={demo.viewMode}
        />
        <small aria-live="polite">
          {segmentItems.find((item) => item.value === demo.viewMode)?.label} view
        </small>
      {:else if selected === 'Color picker'}
        <FreebornColorPicker
          mode={demo.pickerMode}
          bind:value={demo.pickerValue}
          bind:intensity={demo.pickerIntensity}
          label={demo.pickerMode === 'harsh' ? 'Harsh scheme' : 'Normal accent'}
          disabled={demo.disabled}
        />
        <small aria-live="polite">
          {demo.pickerMode === 'harsh'
            ? 'Tints the entire UI: canvas, cards, borders, and cover.'
            : 'Colors only interactive controls: buttons, switches, and focus rings.'}
        </small>
        <small>
          {demo.pickerValue
            ? `${demo.pickerValue.id} · ${demo.pickerValue.hex}`
            : demo.pickerMode === 'harsh'
              ? 'Off (neutral surfaces)'
              : 'Auto (default accent)'}
        </small>
      {:else}
        <div class="symbol"><FieldMark name={shape} hover={demo.hover} /></div>
        <small aria-live="polite">{shape}</small>
      {/if}
    </div>
    {#if selected === 'Video'}
      <div class="options video-options">
        {#if demo.youtubeUrl}
          <FieldSwitch label="Field controls" bind:checked={demo.youtubeField} />
          <FieldSwitch label="Loop" bind:checked={demo.youtubeLoop} />
        {:else}
          <FieldSwitch label="Loop" bind:checked={demo.loop} />
        {/if}
        <FieldSwitch label="Portrait" bind:checked={demo.portrait} />
        {#if !demo.youtubeUrl}<FieldSwitch label="Crop to fill" bind:checked={demo.crop} />{/if}
        <FieldSwitch label="Superellipse" bind:checked={demo.curved} />
        {#if !demo.youtubeUrl || demo.youtubeField}
          {#each videoOptions.filter(([key]) => !demo.youtubeUrl || !['showPip', 'backgroundPlayback'].includes(key)) as [key, label]}<FieldSwitch
              {label}
              bind:checked={demo[key]}
            />{/each}
          {#if !demo.youtubeUrl}<FieldSlider
              fullWidth
              label="Hide controls"
              min={0}
              max={6000}
              step={200}
              display={demo.hideDelay ? demo.hideDelay / 1000 + ' s' : 'Never'}
              bind:value={demo.hideDelay}
            />{/if}
        {/if}
        {#if demo.curved}
          <FieldSlider
            fullWidth
            label="Corner exponent"
            min={2}
            max={6}
            step={0.1}
            display={demo.power.toFixed(1)}
            bind:value={demo.power}
          />
        {/if}
      </div>
      {#if !demo.youtubeUrl || demo.youtubeField}
        <details>
          <summary>Theming</summary>
          <div class="video-theme">
            <FieldVideoTheme
              bind:theme={demo.videoTheme}
              bind:hoverColor={demo.hoverColor}
              hover={demo.buttonHover}
            />
            {#if demo.videoTheme === 'Sync'}
              <small>Synced with the surrounding Field theme</small>
              <FieldThemeSwitcher label="Surrounding theme" bind:value={demo.surroundingTheme} />
            {/if}
          </div>
        </details>
        <details>
          <summary>Buttons and hover</summary>
          <div class="options video-options">
            {#if !demo.youtubeUrl}<FieldSwitch
                label="Center play icon"
                bind:checked={demo.buttonCenter}
              />{/if}
            <FieldSwitch label="Hover effects" bind:checked={demo.buttonHover} />
            <FieldSlider
              fullWidth
              label="Button size"
              min={36}
              max={54}
              bind:value={demo.buttonSize}
              display={demo.buttonSize + ' px'}
            />
            <FieldSwitch label="Button superellipse" bind:checked={demo.buttonCurved} />
            {#if demo.buttonCurved}
              <FieldSlider
                fullWidth
                label="Button exponent"
                min={2}
                max={6}
                step={0.1}
                bind:value={demo.buttonPower}
                display={demo.buttonPower.toFixed(1)}
              />
            {/if}
            {#if demo.buttonHover}
              <FieldSlider
                fullWidth
                label="Hover scale"
                min={1}
                max={1.25}
                step={0.01}
                bind:value={demo.buttonScale}
                display={demo.buttonScale.toFixed(2) + '×'}
              />
              <FieldSlider
                fullWidth
                label="Hover duration"
                min={0}
                max={600}
                step={20}
                bind:value={demo.buttonDuration}
                display={demo.buttonDuration + ' ms'}
              />
            {/if}
            <FieldSlider
              fullWidth
              label="Panel motion"
              min={0}
              max={600}
              step={20}
              bind:value={demo.motionDuration}
              display={demo.motionDuration + ' ms'}
            />
          </div>
        </details>
        {#if demo.showTimeline}
          <div class="options video-options">
            <FieldSwitch label="Use FieldProgress" bind:checked={demo.useProgress} />
            {#if demo.useProgress}
              {@render flowControls()}
              {@render markerControls()}
              <FieldSwitch label="Animate during playback" bind:checked={demo.animated} />
              {#if demo.animated}{@render speedSlider('progressSpeed')}{/if}
            {/if}
          </div>
        {/if}
      {/if}
    {:else if selected === 'Theme switcher'}
      <div class="options">
        <FieldSwitch
          label="Compact switcher"
          bind:checked={
            () => demo.compactTheme,
            (checked) => {
              demo.compactTheme = checked;
            }
          }
        />
      </div>
    {:else if selected === 'Toast'}
      <div class="options toast-options">
        <label>Layout<FieldSelect label="Layout" items={layouts} bind:value={demo.layout} /></label>
        <label>
          Position<FieldSelect label="Position" items={placements} bind:value={demo.placement} />
        </label>
        <label>
          Slide in<FieldSelect label="Slide in" items={slides} bind:value={demo.slide} />
        </label>
        <label>
          Duration<FieldSelect label="Duration" items={durations} bind:value={demo.duration} />
        </label>
        <FieldSwitch label="Superellipse" bind:checked={demo.curved} />
        {#if demo.curved}
          <FieldSlider
            label="Corner exponent"
            min={2}
            max={6}
            step={0.1}
            bind:value={demo.power}
            display={demo.power.toFixed(1)}
          />
        {/if}
      </div>
    {:else if canCurve || standalone}
      <div class="options shape-controls">
        <div class="shape-sliders">
          {#if standalone}
            <FieldSlider
              label="Size"
              min={32}
              max={160}
              step={4}
              bind:value={demo.size}
              display={demo.size + ' px'}
            />
          {/if}
          {#if split}
            {#each [demo.on, demo.off] as state, i}
              <FieldSlider
                label={i === 0 ? 'Toggled exponent' : 'Untoggled exponent'}
                min={2}
                max={6}
                step={0.1}
                disabled={!state.enabled}
                bind:value={state.power}
                display={state.enabled ? state.power.toFixed(1) : standalone ? 'Circle' : 'Default'}
              />
            {/each}
          {:else if standalone || demo.curved}
            <FieldSlider
              label="Corner exponent"
              min={2}
              max={6}
              step={0.1}
              bind:value={demo.power}
              display={demo.power.toFixed(1)}
            />
          {:else}
            <small>
              {demo.circle
                ? 'Turn off Circle to customize corners.'
                : stateful
                  ? 'Enable Superellipse to set shared or separate corners for each state.'
                  : 'Enable Superellipse to adjust the corners.'}
            </small>
          {/if}
        </div>
        <div class="shape-settings">
          {#if selected === 'Slider'}<FieldSwitch
              label="Full width"
              bind:checked={demo.fullWidth}
            />{/if}
          {#if selected === 'Button'}<FieldSwitch label="Quiet" bind:checked={demo.quiet} />{/if}
          {#if selected === 'Nav item'}<FieldSwitch
              label="Show badge"
              bind:checked={demo.navBadge}
            />{/if}
          {#if selected === 'Info'}
            <label class="track-choice">
              Position
              <FieldSelect
                label="Position"
                items={['top', 'bottom', 'left', 'right'] as const}
                bind:value={demo.infoPosition}
              />
            </label>
          {/if}
          {#if selected === 'Checkbox'}<FieldSwitch
              label="Circle"
              bind:checked={
                () => demo.circle,
                (v) => {
                  demo.circle = v;
                  if (v) demo.curved = false;
                }
              }
            />{/if}
          {#if canCurve && !demo.circle}<FieldSwitch
              label="Superellipse"
              bind:checked={demo.curved}
            />{/if}
          {#if stateful && (standalone || demo.curved)}
            <FieldSwitch label="Separate states" bind:checked={demo.separate} />
          {/if}
          {#if split}
            <FieldSwitch label="Toggled superellipse" bind:checked={demo.on.enabled} />
            <FieldSwitch label="Untoggled superellipse" bind:checked={demo.off.enabled} />
            {#if standalone}
              <FieldSwitch label="Toggled" bind:checked={demo.checked} />
            {/if}
          {/if}
          {#if canDisable}<FieldSwitch label="Disabled" bind:checked={demo.disabled} />{/if}
        </div>
      </div>
    {:else if canDisable || ['Progress', 'Mark', 'Badge', 'Tabs', 'Color picker'].includes(selected)}
      <div class="options">
        {#if selected === 'Color picker'}
          <label class="track-choice">
            Mode
            <FieldSelect
              label="Mode"
              items={['normal', 'harsh'] as const}
              bind:value={demo.pickerMode}
            />
          </label>
          {#if demo.pickerMode === 'harsh'}
            <label class="track-choice">
              Intensity
              <FieldSelect
                label="Intensity"
                items={['subtle', 'harsh'] as const}
                bind:value={demo.pickerIntensity}
              />
            </label>
          {/if}
          <FieldSwitch label="Disabled" bind:checked={demo.disabled} />
        {:else if selected === 'Segmented toggle'}
          <FieldSlider
            label="Size"
            min={32}
            max={52}
            step={2}
            bind:value={demo.segmentSize}
            display={demo.segmentSize + ' px'}
          />
          <FieldSwitch label="Show background" bind:checked={demo.segmentSurface} />
          <FieldSwitch label="Show labels" bind:checked={demo.segmentLabels} />
          <FieldSwitch label="Disabled" bind:checked={demo.disabled} />
        {:else if canDisable}
          <FieldSwitch label="Disabled" bind:checked={demo.disabled} />
        {:else if selected === 'Badge'}
          <FieldSelect label="Priority" items={priorities} bind:value={demo.priority} />
        {:else if selected === 'Tabs'}
          {@render speedSlider('flowSpeed')}
          <FieldSlider
            label="Wavelength"
            fullWidth
            min={36}
            max={240}
            step={2}
            bind:value={demo.wavelength}
            display={demo.wavelength + ' units'}
          />
          <FieldSlider
            label="Amplitude"
            fullWidth
            min={0}
            max={12}
            step={0.5}
            bind:value={demo.amplitude}
            display={demo.amplitude + ' units'}
          />
        {:else if selected === 'Progress'}
          <div class="progress-controls">
            <div class="progress-sliders">
              <FieldSlider label="Completion" fullWidth bind:value={demo.progress} />
              {#if demo.animated}
                {@render speedSlider('progressSpeed')}
              {/if}
            </div>
            <div class="progress-settings">
              <FieldSwitch label="Playback marker" bind:checked={demo.progressDot} />
              {#if demo.progressDot}{@render markerControls()}{/if}
              <FieldSwitch label="Animate" bind:checked={demo.animated} />
            </div>
          </div>
          {@render flowControls()}
        {:else if selected === 'Mark'}
          <FieldSwitch label="Hover animation" bind:checked={demo.hover} />
          {#each shapes as entry, i}
            <button aria-pressed={demo.shape === i} onclick={() => (demo.shape = i)}>
              {entry.name}
            </button>
          {/each}
        {/if}
      </div>
    {/if}
    <div class="row">
      <strong>Svelte usage</strong>
      <button onclick={copy} aria-live="polite">
        <Copy size={16} />{copied && copiedCode === code ? copied : 'Copy code'}
      </button>
    </div>
    <pre><code>{code}</code></pre>
  </div>
</div>

<style>
  .cinema {
    width: 100%;
    display: flex;
    gap: 16px;
    flex-wrap: wrap;
  }
  .profile {
    display: flex;
    align-items: center;
    gap: 10px;
  }
  .screen {
    flex: 1 1 300px;
    min-width: 0;
    align-self: center;
  }
  .player {
    width: min(100%, 680px);
  }
  .portrait {
    width: min(100%, 248px);
  }
  .play {
    display: grid;
    grid-template-columns: minmax(184px, 1fr) minmax(0, 4fr);
    gap: 24px;
  }
  .choices {
    display: flex;
    flex-direction: column;
    gap: 5px;
  }
  .options button {
    justify-content: start;
    padding: 0 18px;
    border-radius: 30px;
    gap: 12px;
  }
  .options button:hover {
    background: var(--mist);
  }
  .options button[aria-pressed='true'] {
    background: var(--selection);
    font-weight: 550;
  }
  .results {
    display: grid;
    gap: 4px;
    width: min(100%, 320px);
  }
  .nav-demo {
    display: grid;
    gap: 5px;
    width: min(100%, 260px);
  }
  .info-demo {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    font-size: 16px;
    font-weight: 500;
  }
  .panel {
    min-width: 0;
    position: sticky;
    top: 12px;
    align-self: start;
  }
  p {
    color: var(--secondary);
    font-weight: 400;
    margin: 4px 0 22px;
  }
  .stage {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    justify-items: center;
    align-content: center;
    gap: 18px;
    min-height: 210px;
    background: var(--field-surface);
    border-radius: 18px;
    padding: 20px 12px;
    margin-bottom: 12px;
  }
  .progress-panel {
    position: relative;
    top: auto;
  }
  .progress-panel .stage {
    min-height: 116px;
    padding-block: 16px;
  }
  @media (min-height: 520px) {
    .progress-panel .stage {
      position: sticky;
      top: 8px;
      z-index: 2;
      box-shadow: 0 4px 16px rgb(16 42 58 / 6%);
    }
    .progress-panel .options :global(:is(input, select, button)) {
      scroll-margin-top: 152px;
    }
  }
  .stage.cover {
    padding: 0;
    overflow: hidden;
    min-height: 0;
  }
  .theme-demo {
    width: 100%;
  }
  .theme-body {
    display: grid;
    gap: 16px;
    max-width: 560px;
    margin: auto;
    padding: clamp(12px, 3vw, 28px);
  }
  .theme-body .row {
    font-size: 20px;
    letter-spacing: -0.04em;
  }
  .symbol {
    width: 96px;
    height: 96px;
  }
  .progress-controls {
    width: 100%;
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 280px), 1fr));
    gap: 16px 40px;
    align-items: start;
  }
  .progress-sliders,
  .progress-settings {
    display: grid;
    min-width: 0;
    gap: 8px;
  }
  .progress-sliders > :global(label[data-field]),
  .progress-settings > :global(button[role='switch']) {
    width: 100%;
  }
  .progress-settings > :global(button[role='switch']) {
    justify-content: space-between;
    padding-inline: 0;
    min-height: 44px;
  }
  .track-choice {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
  }
  .options {
    display: flex;
    flex-wrap: wrap;
    gap: 8px 20px;
    padding: 4px 0 16px;
    border-bottom: 1px solid var(--divider);
    margin-bottom: 10px;
  }
  summary {
    cursor: pointer;
    padding: 10px 0 18px;
    font-weight: 550;
  }
  .embed-actions {
    display: flex;
    flex-wrap: wrap;
    gap: 12px 20px;
    align-items: center;
    margin-bottom: 18px;
  }
  .embed-actions a {
    text-decoration: underline;
    text-underline-offset: 3px;
  }
  .source {
    display: flex;
    align-items: end;
    gap: 12px;
    flex-wrap: wrap;
    margin-bottom: 18px;
  }
  .source :global(label) {
    flex: 1 1 210px;
    min-width: 0;
  }
  .video-theme {
    display: grid;
    gap: 12px;
    padding-bottom: 18px;
  }
  .video-options {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 215px), 1fr));
    gap: 8px 24px;
  }
  .shape-controls {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 280px), 1fr));
    align-items: start;
    gap: 16px 40px;
  }
  .shape-sliders,
  .shape-settings {
    display: grid;
    gap: 8px;
    min-width: 0;
  }
  .shape-settings > :global(button) {
    width: 100%;
    justify-content: space-between;
    padding-inline: 0;
  }
  .shape-sliders small {
    padding-top: 12px;
    line-height: 1.5;
  }
  .shape-sliders > :global(label[data-field]) {
    width: 100%;
  }
  .notice-actions {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: 8px;
  }
  .toast-options label {
    display: grid;
    gap: 6px;
    font-size: 15px;
    flex: 1 1 145px;
  }
  .row button {
    color: var(--focus);
    font-size: 14px;
  }
  pre {
    white-space: pre-wrap;
    overflow-wrap: anywhere;
    margin: 6px 0 0;
    font-size: 14px;
    line-height: 1.65;
    color: light-dark(#254761, var(--field-secondary));
  }
  @media (max-width: 720px) {
    .cinema {
      width: 100%;
      display: flex;
      gap: 16px;
      flex-wrap: wrap;
    }
    .profile {
      display: flex;
      align-items: center;
      gap: 10px;
    }
    .screen {
      flex: 1 1 300px;
      min-width: 0;
      align-self: center;
    }
    .player {
      width: min(100%, 680px);
    }
    .portrait {
      width: min(100%, 248px);
    }
    .play {
      display: block;
    }
    .choices {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      margin-bottom: 16px;
    }

    .choices :global(.field-nav-item) {
      font-size: 14px;
      padding: 0 3px;
      justify-content: center;
      gap: 6px;
    }
    .options {
      gap: 4px 12px;
    }
    .options button {
      padding: 0 10px;
    }
    pre {
      font-size: 12px;
    }
  }
  @media (max-width: 480px) {
    .choices {
      grid-template-columns: repeat(2, 1fr);
    }

    .choices :global(svg) {
      display: none;
    }
  }
</style>
