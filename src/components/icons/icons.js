// CCE StableOS — small inline SVG icon set.
// One line style (24px grid, 2px round stroke, currentColor) so chips and
// buttons take the colour of their own text instead of a full-colour emoji.
// Use cceIcon('horseshoe') anywhere an HTML string is built.
(function(){
  const STROKE={
    home:'<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
    snowflake:'<path d="M12 2v20M3.3 7l17.4 10M3.3 17 20.7 7M9 3.8l3 2.2 3-2.2M9 20.2l3-2.2 3 2.2M3.5 10.6l3.4-1.4-.4-3.7M20.5 13.4l-3.4 1.4.4 3.7M3.5 13.4l3.4 1.4-.4 3.7M20.5 10.6l-3.4-1.4.4-3.7"/>',
    exit:'<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>',
    worm:'<path d="M4.8 13.82 L5.26 13.47 L5.7 13.15 L6.11 12.87 L6.48 12.63 L6.81 12.45 L7.09 12.33 L7.33 12.25 L7.53 12.21 L7.7 12.2 L7.87 12.21 L8.07 12.25 L8.31 12.33 L8.59 12.45 L8.92 12.63 L9.29 12.87 L9.7 13.15 L10.14 13.47 L10.6 13.82 L11.09 14.2 L11.61 14.58 L12.16 14.97 L12.75 15.33 L13.37 15.67 L14.04 15.97 L14.76 16.2 L15.52 16.35 L16.3 16.4 L17.08 16.35 L17.84 16.2 L18.56 15.97 L19.23 15.67 L19.85 15.33 L20.44 14.97 L20.99 14.58 L21.51 14.2 L22 13.82 A2.3 2.3 0 0 0 19.2 10.18 L18.74 10.53 L18.3 10.85 L17.89 11.13 L17.52 11.37 L17.19 11.55 L16.91 11.67 L16.67 11.75 L16.47 11.79 L16.3 11.8 L16.13 11.79 L15.93 11.75 L15.69 11.67 L15.41 11.55 L15.08 11.37 L14.71 11.13 L14.3 10.85 L13.86 10.53 L13.4 10.18 L12.91 9.8 L12.39 9.42 L11.84 9.03 L11.25 8.67 L10.63 8.33 L9.96 8.03 L9.24 7.8 L8.48 7.65 L7.7 7.6 L6.92 7.65 L6.16 7.8 L5.44 8.03 L4.77 8.33 L4.15 8.67 L3.56 9.03 L3.01 9.42 L2.49 9.8 L2 10.18 A2.3 2.3 0 0 0 4.8 13.82Z"/><path d="M8.03 12.24L9.09 7.76 M10.95 14.09L13.74 10.43 M16.02 16.39L16.24 11.8"/>',
    bug:'<path d="m8 2 1.9 1.9M14.1 3.9 16 2M9 7.1v-1a3 3 0 1 1 6 0v1M12 20c-3.3 0-6-2.7-6-6v-3a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v3c0 3.3-2.7 6-6 6M12 20v-9M6.5 9C4.6 8.8 3 7.1 3 5M6 13H2M3 21c0-2.1 1.7-3.9 3.8-4M21 5c0 2.1-1.6 3.8-3.5 4M22 13h-4M17.2 17c2.1.1 3.8 1.9 3.8 4"/>',
    syringe:'<path d="m18 2 4 4M17 7l3-3M19 9 8.7 19.3a2.4 2.4 0 0 1-3.4 0l-.6-.6a2.4 2.4 0 0 1 0-3.4L15 5M9 11l4 4M5 19l-3 3M14 4l6 6"/>',
    alert:'<path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0zM12 9v4M12 17h.01"/>',
    stethoscope:'<path d="M5 2H4a2 2 0 0 0-2 2v5a6 6 0 0 0 12 0V4a2 2 0 0 0-2-2h-1M8 15a6 6 0 0 0 12 0v-3"/><circle cx="20" cy="10" r="2"/>',
    file:'<path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5z"/><path d="M14 2v6h6M16 13H8M16 17H8M10 9H8"/>',
    scroll:'<path d="M8 21h12a2 2 0 0 0 2-2v-2H10v2a2 2 0 1 1-4 0V5a2 2 0 1 0-4 0v3h4M19 17V5a2 2 0 0 0-2-2H4M15 8h-5M15 12h-5"/>',
    pencil:'<path d="M17 3a2.8 2.8 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5z"/><path d="m15 5 4 4"/>',
    tooth:'<path d="M7 3C4.5 3 3 5 3 7.5c0 3 1.5 4.5 2 7.5.4 2.6.8 6 2.5 6 1.6 0 1.8-3 2.5-5 .3-1 .9-1.5 2-1.5s1.7.5 2 1.5c.7 2 .9 5 2.5 5 1.7 0 2.1-3.4 2.5-6 .5-3 2-4.5 2-7.5C21 5 19.5 3 17 3c-2 0-3 1-5 1S9 3 7 3z"/>',
    calendar:'<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
    clipboard:'<rect x="8" y="2" width="8" height="4" rx="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2M9 12h6M9 16h4"/>',
    wallet:'<path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1"/><path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4"/>',
    horse:'<path d="M5.2 15.4C3.4 10.3 7 4.9 14.4 4.5l-1.3 2.6C9.3 7.6 6.8 10.6 7 14.6"/><path d="M14.4 4.5 17 3l-.4 3.4c.9.9 1.6 2.2 2.1 3.6l2 3.4c.6 1.1.2 2.5-1 2.8l-1.2.2c-.6.1-1.2-.3-1.4-.8-.3-.7-1-1-1.6-.7l-.8.4c-.6.4-.8 1.2-.6 1.9l.6 2.4c.3 1.1-.5 2.1-1.6 2.1-.5 0-1-.2-1.3-.6L6 16.6"/><path d="M15.4 9.2h.01"/>',
    fence:'<path d="M5 4v17M19 4v17M5 8h14M5 13h14M3 21h4M17 21h4"/>',
    instagram:'<rect x="2" y="2" width="20" height="20" rx="5"/><circle cx="12" cy="12" r="4"/><path d="M17.5 6.5h.01"/>',
    check:'<circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/>',
    checkbox:'<rect x="3" y="3" width="18" height="18" rx="2"/><path d="m9 12 2 2 4-4"/>',
    xcircle:'<circle cx="12" cy="12" r="10"/><path d="m15 9-6 6M9 9l6 6"/>',
    plus:'<path d="M12 5v14M5 12h14"/>',
    users:'<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8"/>',
    user:'<path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
    save:'<path d="M15.2 3a2 2 0 0 1 1.4.6l3.8 3.8a2 2 0 0 1 .6 1.4V19a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z"/><path d="M17 21v-7a1 1 0 0 0-1-1H8a1 1 0 0 0-1 1v7M7 3v4a1 1 0 0 0 1 1h7"/>',
    hourglass:'<path d="M5 22h14M5 2h14M17 22v-4.2a2 2 0 0 0-.6-1.4L12 12l-4.4 4.4a2 2 0 0 0-.6 1.4V22M7 2v4.2a2 2 0 0 0 .6 1.4L12 12l4.4-4.4a2 2 0 0 0 .6-1.4V2"/>',
    target:'<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/>',
    lock:'<rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
    unlock:'<rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 9.9-1"/>',
    search:'<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
    card:'<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20"/>',
    printer:'<path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2M6 9V3a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v6"/><rect x="6" y="14" width="12" height="8" rx="1"/>',
    bell:'<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.9 1.9 0 0 0 3.4 0"/>',
    trophy:'<path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6M18 9h1.5a2.5 2.5 0 0 0 0-5H18M4 22h16M10 14.7V17c0 .6-.5 1-1 1.2C7.9 18.8 7 20.2 7 22M14 14.7V17c0 .6.5 1 1 1.2 1.1.6 2 2 2 3.8M18 2H6v7a6 6 0 0 0 12 0z"/>',
    heart:'<path d="M19 14c1.5-1.5 3-3.2 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.8 0-3 .5-4.5 2-1.5-1.5-2.7-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4 3 5.5l7 7z"/>',
    cap:'<path d="M22 10 12 5 2 10l10 5z"/><path d="M6 12v5c3 3 9 3 12 0v-5M22 10v6"/>',
    message:'<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
    chart:'<path d="M3 3v18h18M18 17V9M13 17V5M8 17v-3"/>',
    trend:'<path d="M22 7 13.5 15.5l-5-5L2 17"/><path d="M16 7h6v6"/>',
    banknote:'<rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="2"/><path d="M6 12h.01M18 12h.01"/>',
    receipt:'<path d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1z"/><path d="M16 8h-6a2 2 0 1 0 0 4h4a2 2 0 1 1 0 4H8M12 17.5v-11"/>',
    map:'<path d="M14.1 6.3 9 3.3a2 2 0 0 0-1.8 0L3.6 5.1A1 1 0 0 0 3 6v14a1 1 0 0 0 1.4.9l3.5-1.8a2 2 0 0 1 1.8 0l5.1 3a2 2 0 0 0 1.8 0l3.6-1.8a1 1 0 0 0 .8-.9V5a1 1 0 0 0-1.4-.9l-3.5 1.8a2 2 0 0 1-1.8 0z"/><path d="M15 6v15M9 3v15"/>',
    phone:'<rect x="5" y="2" width="14" height="20" rx="2"/><path d="M12 18h.01"/>',
    back:'<path d="m12 19-7-7 7-7M19 12H5"/>',
    timer:'<path d="M10 2h4M12 14l3-3"/><circle cx="12" cy="14" r="8"/>',
    clock:'<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
    sand:'<path d="M2 20h20"/><path d="M3.5 20C5 12.5 8.2 7 12 7s7 5.5 8.5 13"/><path d="M10 12h.01M14 13h.01M12 16h.01M8.5 16.5h.01M15.5 17h.01M11 19h.01"/>',
    leaf:'<path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.5 19 2c1 2 2 4.2 2 8 0 5.5-4.8 10-10 10z"/><path d="M2 21c0-3 1.9-5.4 5.1-6C9.5 14.5 12 13 13 12"/>',
    gear:'<path d="M12.2 2h-.4a2 2 0 0 0-2 2v.2a2 2 0 0 1-1 1.7l-.4.3a2 2 0 0 1-2 0l-.2-.1a2 2 0 0 0-2.7.7l-.2.4a2 2 0 0 0 .7 2.7l.2.1a2 2 0 0 1 1 1.7v.5a2 2 0 0 1-1 1.7l-.2.1a2 2 0 0 0-.7 2.7l.2.4a2 2 0 0 0 2.7.7l.2-.1a2 2 0 0 1 2 0l.4.3a2 2 0 0 1 1 1.7v.2a2 2 0 0 0 2 2h.4a2 2 0 0 0 2-2v-.2a2 2 0 0 1 1-1.7l.4-.3a2 2 0 0 1 2 0l.2.1a2 2 0 0 0 2.7-.7l.2-.4a2 2 0 0 0-.7-2.7l-.2-.1a2 2 0 0 1-1-1.7v-.5a2 2 0 0 1 1-1.7l.2-.1a2 2 0 0 0 .7-2.7l-.2-.4a2 2 0 0 0-2.7-.7l-.2.1a2 2 0 0 1-2 0l-.4-.3a2 2 0 0 1-1-1.7V4a2 2 0 0 0-2-2z"/><circle cx="12" cy="12" r="3"/>',
    medal:'<path d="M7.2 15 2.7 7.1a2 2 0 0 1 .1-2.2l1.6-2.1A2 2 0 0 1 6 2h12a2 2 0 0 1 1.6.8l1.6 2.1a2 2 0 0 1 .1 2.2L16.8 15M11 12 5.1 2.2M13 12l5.9-9.8M8 7h8"/><circle cx="12" cy="17" r="5"/>',
    scale:'<path d="m16 16 3-8 3 8c-.9.6-1.9 1-3 1s-2.1-.4-3-1zM2 16l3-8 3 8c-.9.6-1.9 1-3 1s-2.1-.4-3-1zM7 21h10M12 3v18M3 7h2c2 0 5-1 7-2 2 1 5 2 7 2h2"/>',
    clip:'<path d="m21.4 11-9.2 9.2a6 6 0 0 1-8.5-8.5l8.6-8.6A4 4 0 1 1 18 8.8l-8.6 8.6a2 2 0 0 1-2.8-2.8l8.5-8.5"/>',
    key:'<circle cx="7.5" cy="15.5" r="5.5"/><path d="m21 2-9.6 9.6M15.5 7.5l3 3L22 7l-3-3"/>',
    refresh:'<path d="M3 12a9 9 0 0 1 9-9 9.8 9.8 0 0 1 6.7 2.7L21 8M21 3v5h-5M21 12a9 9 0 0 1-9 9 9.8 9.8 0 0 1-6.7-2.7L3 16M8 16H3v5"/>',
    mail:'<rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-9 5.7a2 2 0 0 1-2 0L2 7"/>',
    hand:'<path d="M18 11V6a2 2 0 0 0-4 0M14 10V4a2 2 0 0 0-4 0v2M10 10.5V6a2 2 0 0 0-4 0v8M18 8a2 2 0 1 1 4 0v6a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.9-6-2.3l-3.6-3.6a2 2 0 0 1 2.8-2.8L7 15"/>',
    note:'<path d="M12.5 22H18a2 2 0 0 0 2-2V7l-5-5H6a2 2 0 0 0-2 2v9.5"/><path d="M14 2v4a2 2 0 0 0 2 2h4M13.4 15.6a1 1 0 1 0-3-3l-5 5a2 2 0 0 0-.5.9l-.8 2.9a.5.5 0 0 0 .6.6l2.9-.8a2 2 0 0 0 .9-.5z"/>',
    monitor:'<rect x="2" y="3" width="20" height="14" rx="2"/><path d="M8 21h8M12 17v4"/>',
    shield:'<path d="M20 13c0 5-3.5 7.5-7.7 9a1 1 0 0 1-.7 0C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.2-2.7a1.2 1.2 0 0 1 1.6 0C14.5 3.8 17 5 19 5a1 1 0 0 1 1 1z"/>',
    sunrise:'<path d="M12 2v8M4.9 10.9l1.4 1.4M2 18h2M20 18h2M19.1 10.9l-1.4 1.4M22 22H2M8 6l4-4 4 4M16 18a4 4 0 0 0-8 0"/>',
    sunset:'<path d="M12 10V2M4.9 10.9l1.4 1.4M2 18h2M20 18h2M19.1 10.9l-1.4 1.4M22 22H2M16 6l-4 4-4-4M16 18a4 4 0 0 0-8 0"/>',
    eraser:'<path d="m7 21-4.3-4.3c-1-1-1-2.5 0-3.4l9.6-9.6c1-1 2.5-1 3.4 0l5.6 5.6c1 1 1 2.5 0 3.4L13 21M22 21H7M5 11l9 9"/>',
    microscope:'<path d="M6 18h8M3 22h18M14 22a7 7 0 1 0 0-14h-1M9 14h2M9 12a2 2 0 0 1-2-2V6h6v4a2 2 0 0 1-2 2zM12 6V3a1 1 0 0 0-1-1H9a1 1 0 0 0-1 1v3"/>',
    wheat:'<path d="M2 22 16 8M3.5 12.5 5 11l1.5 1.5a3.5 3.5 0 0 1 0 5L5 19l-1.5-1.5a3.5 3.5 0 0 1 0-5zM7.5 8.5 9 7l1.5 1.5a3.5 3.5 0 0 1 0 5L9 15l-1.5-1.5a3.5 3.5 0 0 1 0-5zM11.5 4.5 13 3l1.5 1.5a3.5 3.5 0 0 1 0 5L13 11l-1.5-1.5a3.5 3.5 0 0 1 0-5zM20 2h2v2a4 4 0 0 1-4 4h-2V6a4 4 0 0 1 4-4zM11.5 17.5 13 19l-1.5 1.5a3.5 3.5 0 0 1-5 0L5 19l1.5-1.5a3.5 3.5 0 0 1 5 0zM15.5 13.5 17 15l-1.5 1.5a3.5 3.5 0 0 1-5 0L9 15l1.5-1.5a3.5 3.5 0 0 1 5 0zM19.5 9.5 21 11l-1.5 1.5a3.5 3.5 0 0 1-5 0L13 11l1.5-1.5a3.5 3.5 0 0 1 5 0z"/>',
    wrench:'<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.8-3.8a6 6 0 0 1-7.9 7.9l-6.9 6.9a2.1 2.1 0 0 1-3-3l6.9-6.9a6 6 0 0 1 7.9-7.9z"/>',
    ban:'<circle cx="12" cy="12" r="10"/><path d="m4.9 4.9 14.2 14.2"/>',
    pin:'<path d="M20 10c0 5-5.5 10.2-7.4 11.8a1 1 0 0 1-1.2 0C9.5 20.2 4 15 4 10a8 8 0 0 1 16 0"/><circle cx="12" cy="10" r="3"/>',
    star:'<path d="M11.5 2.3a.5.5 0 0 1 1 0l2.3 4.7a2.1 2.1 0 0 0 1.6 1.2l5.2.8a.5.5 0 0 1 .3.9l-3.7 3.6a2.1 2.1 0 0 0-.6 1.9l.9 5.1a.5.5 0 0 1-.8.6l-4.6-2.4a2.1 2.1 0 0 0-2 0L6.4 21a.5.5 0 0 1-.8-.6l.9-5.1a2.1 2.1 0 0 0-.6-1.9L2.2 9.8a.5.5 0 0 1 .3-.9l5.2-.8a2.1 2.1 0 0 0 1.6-1.2z"/>',
    droplet:'<path d="M12 22a7 7 0 0 0 7-7c0-2-1-3.9-3-5.5s-3.5-4-4-6.5c-.5 2.5-2 4.9-4 6.5C6 11.1 5 13 5 15a7 7 0 0 0 7 7z"/>',
    gem:'<path d="M6 3h12l4 6-10 13L2 9z"/><path d="M11 3 8 9l4 13 4-13-3-6M2 9h20"/>',
    footprints:'<path d="M4 16v-2.4C4 11.5 3 10.5 3 8c0-2.7 1.5-6 4.5-6C9.4 2 10 3.8 10 5.5c0 3.1-2 5.7-2 8.7V16a2 2 0 1 1-4 0zM20 20v-2.4c0-2.1 1-3.1 1-5.6 0-2.7-1.5-6-4.5-6C14.6 6 14 7.8 14 9.5c0 3.1 2 5.7 2 8.7V20a2 2 0 1 0 4 0zM16 17h4M4 13h4"/>',
    tag:'<path d="M12.6 2.6A2 2 0 0 0 11.2 2H4a2 2 0 0 0-2 2v7.2a2 2 0 0 0 .6 1.4l8.7 8.7a2.4 2.4 0 0 0 3.4 0l6.6-6.6a2.4 2.4 0 0 0 0-3.4z"/><path d="M7.5 7.5h.01"/>',
    zap:'<path d="M4 14a1 1 0 0 1-.8-1.6l9.9-10.2a.5.5 0 0 1 .9.5l-1.9 6A1 1 0 0 0 13 10h7a1 1 0 0 1 .8 1.6l-9.9 10.2a.5.5 0 0 1-.9-.5l1.9-6A1 1 0 0 0 11 14z"/>',
    pause:'<rect x="14" y="4" width="4" height="16" rx="1"/><rect x="6" y="4" width="4" height="16" rx="1"/>',
    flag:'<path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1zM4 22v-7"/>',
    trash:'<path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M10 11v6M14 11v6"/>'
  };
  const FILL={
    dot:'<circle cx="12" cy="12" r="6"/>',
    // Horseshoe: open at the heels, three nail holes each side.
    horseshoe:'<path fill-rule="evenodd" d="M5.2 20.5 3.4 10.5A8.6 8.6 0 0 1 20.6 10.5L18.8 20.5H15.3L16.4 10.5A4.4 4.4 0 0 0 7.6 10.5L8.7 20.5ZM5.4 16.2a.8.8 0 1 0 1.6 0a.8.8 0 1 0-1.6 0ZM4.8 11.6a.8.8 0 1 0 1.6 0a.8.8 0 1 0-1.6 0ZM6.7 6.3a.8.8 0 1 0 1.6 0a.8.8 0 1 0-1.6 0ZM17 16.2a.8.8 0 1 0 1.6 0a.8.8 0 1 0-1.6 0ZM17.6 11.6a.8.8 0 1 0 1.6 0a.8.8 0 1 0-1.6 0ZM15.7 6.3a.8.8 0 1 0 1.6 0a.8.8 0 1 0-1.6 0Z"/>'
  };
  function cceIcon(name,cls){
    const c='cce-ic cce-ic-'+name+(cls?' '+cls:'');
    if(FILL[name])return '<svg class="'+c+'" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false">'+FILL[name]+'</svg>';
    if(STROKE[name])return '<svg class="'+c+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">'+STROKE[name]+'</svg>';
    return '';
  }
  // ---- Emoji -> line icon (v4.71.0) ----
  // The app's labels, buttons, titles and messages were written with emoji.
  // Rather than keep two styles, every emoji in the visible UI that has a
  // line icon below is swapped for it as the page renders. Form fields,
  // <option>s, scripts and printed sheets (their own windows) keep text.
  const EMOJI={
    '✅':'check','☑':'checkbox','❌':'xcircle','⚠':'alert','⛔':'ban','🚫':'ban','🟢':'dot',
    '🐴':'horse','🐎':'horse','🏇':'fence','🦶':'footprints',
    '📅':'calendar','🗓':'calendar','📋':'clipboard','📝':'note','📄':'file','📜':'scroll','🧾':'receipt','📎':'clip',
    '➕':'plus','🗑':'trash','✏':'pencil','💾':'save','🖨':'printer','🔍':'search','🔄':'refresh','🔙':'back',
    '💰':'banknote','💸':'banknote','💳':'card','📊':'chart','📈':'trend',
    '👥':'users','👤':'user','🎓':'cap','👋':'hand','🙏':'heart',
    '⏳':'hourglass','⏱':'timer','⏰':'clock','⏸':'pause',
    '🔐':'lock','🔒':'lock','🔓':'unlock','🔑':'key','🛡':'shield',
    '🎯':'target','🏆':'trophy','🏅':'medal','🎖':'medal','⭐':'star','🌟':'star','🏁':'flag','⚖':'scale','🗺':'map','📍':'pin',
    '🔔':'bell','💬':'message','📩':'mail','📱':'phone','📲':'phone','🖥':'monitor',
    '🏠':'home','❄':'snowflake','🌿':'leaf','🌳':'leaf','🌾':'wheat','🌅':'sunrise','🌆':'sunset','🚿':'droplet','💎':'gem','🏷':'tag','⚡':'zap','🧹':'eraser','🏖':'sand','◎':'instagram',
    '⚙':'gear','🛠':'wrench','🔧':'wrench','🩺':'stethoscope','💉':'syringe','🐛':'worm','🪱':'worm','🦷':'tooth','🔬':'microscope'
  };
  const RE=new RegExp('('+Object.keys(EMOJI).sort((a,b)=>b.length-a.length).map(k=>k.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('|')+')\uFE0F?','gu');
  const SKIP=new Set(['SCRIPT','STYLE','TEXTAREA','INPUT','SELECT','OPTION','OPTGROUP','TITLE','CODE','PRE','NOSCRIPT','svg','SVG']);
  function iconFor(ch){return cceIcon(EMOJI[ch.replace('\uFE0F','')]||'');}
  function swapText(node){
    const v=node.nodeValue;
    if(!v||!RE.test(v))return;
    RE.lastIndex=0;
    const el=node.parentNode;
    if(!el||el.nodeType!==1||SKIP.has(el.tagName)||el.closest('svg,[data-no-icons],.cce-header-action,[contenteditable="true"]'))return;
    // Keep the original text node for the text after the last emoji, so
    // other observers (i18n) still track it.
    const parts=v.split(RE);
    const frag=document.createDocumentFragment();
    for(let i=0;i<parts.length-1;i++){
      if(i%2===0){if(parts[i])frag.appendChild(document.createTextNode(parts[i]));}
      else{const t=document.createElement('template');t.innerHTML=iconFor(parts[i]);frag.appendChild(t.content);}
    }
    el.insertBefore(frag,node);
    node.nodeValue=parts[parts.length-1];
  }
  function swapAttrs(el){
    const ph=el.getAttribute&&el.getAttribute('placeholder');
    if(ph&&RE.test(ph)){RE.lastIndex=0;el.setAttribute('placeholder',ph.replace(RE,'').replace(/^\s+/,''));if(/search/i.test(ph)||ph.indexOf('🔍')>=0)el.classList.add('cce-search-field');}
    RE.lastIndex=0;
  }
  function swapIn(root){
    if(!root)return;
    if(root.nodeType===3){swapText(root);return;}
    if(root.nodeType!==1)return;
    if(root.tagName==='INPUT'||root.tagName==='TEXTAREA'){swapAttrs(root);return;}
    if(SKIP.has(root.tagName))return;
    const texts=[];
    const tw=document.createTreeWalker(root,NodeFilter.SHOW_TEXT|NodeFilter.SHOW_ELEMENT);
    let n;
    while((n=tw.nextNode())){
      if(n.nodeType===3){if(RE.test(n.nodeValue)){RE.lastIndex=0;texts.push(n);}RE.lastIndex=0;}
      else if(n.tagName==='INPUT'||n.tagName==='TEXTAREA')swapAttrs(n);
    }
    texts.forEach(swapText);
  }
  function startSwapping(){
    if(!document.body||window.CCE.icons.observing)return;
    window.CCE.icons.observing=true;
    swapIn(document.body);
    new MutationObserver(list=>{
      for(const m of list){
        if(m.type==='characterData')swapText(m.target);
        else if(m.type==='attributes')swapAttrs(m.target);
        else m.addedNodes.forEach(swapIn);
      }
    }).observe(document.body,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:['placeholder']});
  }

  window.cceIcon=cceIcon;
  window.CCE=window.CCE||{};
  window.CCE.icons={get:cceIcon,names:Object.keys(STROKE).concat(Object.keys(FILL)),emoji:EMOJI,swapIn,observing:false};
  if(typeof document!=='undefined'){
    if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',startSwapping);
    else startSwapping();
  }
})();
