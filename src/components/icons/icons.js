// CCE StableOS — small inline SVG icon set.
// One line style (24px grid, 2px round stroke, currentColor) so chips and
// buttons take the colour of their own text instead of a full-colour emoji.
// Use cceIcon('horseshoe') anywhere an HTML string is built.
(function(){
  const STROKE={
    home:'<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
    snowflake:'<path d="M12 2v20M3.3 7l17.4 10M3.3 17 20.7 7M9 3.8l3 2.2 3-2.2M9 20.2l3-2.2 3 2.2M3.5 10.6l3.4-1.4-.4-3.7M20.5 13.4l-3.4 1.4.4 3.7M3.5 13.4l3.4 1.4-.4 3.7M20.5 10.6l-3.4-1.4.4-3.7"/>',
    exit:'<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>',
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
    trash:'<path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M10 11v6M14 11v6"/>'
  };
  const FILL={
    // Horseshoe: open at the heels, three nail holes each side.
    horseshoe:'<path fill-rule="evenodd" d="M5.2 20.5 3.4 10.5A8.6 8.6 0 0 1 20.6 10.5L18.8 20.5H15.3L16.4 10.5A4.4 4.4 0 0 0 7.6 10.5L8.7 20.5ZM5.4 16.2a.8.8 0 1 0 1.6 0a.8.8 0 1 0-1.6 0ZM4.8 11.6a.8.8 0 1 0 1.6 0a.8.8 0 1 0-1.6 0ZM6.7 6.3a.8.8 0 1 0 1.6 0a.8.8 0 1 0-1.6 0ZM17 16.2a.8.8 0 1 0 1.6 0a.8.8 0 1 0-1.6 0ZM17.6 11.6a.8.8 0 1 0 1.6 0a.8.8 0 1 0-1.6 0ZM15.7 6.3a.8.8 0 1 0 1.6 0a.8.8 0 1 0-1.6 0Z"/>'
  };
  function cceIcon(name,cls){
    const c='cce-ic cce-ic-'+name+(cls?' '+cls:'');
    if(FILL[name])return '<svg class="'+c+'" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false">'+FILL[name]+'</svg>';
    if(STROKE[name])return '<svg class="'+c+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">'+STROKE[name]+'</svg>';
    return '';
  }
  window.cceIcon=cceIcon;
  window.CCE=window.CCE||{};
  window.CCE.icons={get:cceIcon,names:Object.keys(STROKE).concat(Object.keys(FILL))};
})();
