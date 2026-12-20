const paths={
light:'M10 37L36 6l8-2-2 9-30 26M6 26l16 16M4 44l9-9m5-6 18-18M3 40l5 5',
heavy:'M16 31L32 4l11 1 1 11-26 18M10 24l13 14M4 43l12-13M7 38l4 4M23 26l15-15M7 5v12M1 11h12',
guard:'M24 3l17 7-2 16q-2 9-15 18Q11 35 9 26L7 10Zm0 6v29M12 15l12 8 12-8',
roll:'M6 28a18 18 0 1 1 8 11M4 19l2 11 10-6M34 21Q15 9 15 27q2 11 13 4l6-6-10-1',
magic:'M24 2l5 17 16 5-16 4-5 18-5-18-16-4 16-5ZM8 12a20 20 0 0 1 8-6m16 0a19 19 0 0 1 9 9M7 33l8 8m18-1 7-7',
heal:'M17 5h14v6H17zM20 11v6Q5 24 11 36q3 7 13 7t13-7q6-12-9-19v-6M11 28q5-4 13 0t13 0m-22 5 4 5',
lock:'M40 24a16 16 0 1 1-32 0 16 16 0 1 1 32 0M24 1v13M1 24h13M24 34v13m10-23h13M21 24l3-3 3 3-3 3z',
rest:'M5 28h38L32 37H16ZM24 37v6m-10 1h20M18 24C6 16 23 12 22 3c7 6 2 11 8 12l4-6q8 10-4 15M23 24l2-6',
pause:'M16 10v28m16-28v28',
play:'M14 7l25 17-25 17Z',
hero:'M9 32V18q0-14 15-15 15 1 15 15v14l-11 9V26l9-6-13 3-13-3 9 6v15zM24 3v14',
sound:'M5 19h9L26 8v32L14 29H5ZM32 16q8 8 0 16m5-22q14 14 0 28',
image:'M4 7h40v34H4zM5 35l11-13 8 7 8-13 12 16M19 15a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
settings:'M5 12h10m9 0h19M5 24h22m9 0h7M5 36h10m9 0h19M23 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0M35 24a4 4 0 1 1-8 0 4 4 0 1 1 8 0M23 36a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
gem:'M24 2l13 22-13 22-13-22zM24 11l4 13-4 13-4-13zM4 24h7m26 0h7',
close:'M11 11l26 26M11 37l26-26',
map:'M5 12l12-7 14 7 12-7v31l-12 7-14-7-12 7ZM17 5v31m14-24v31',
hud:'M5 10h38v28H5zM12 24h10m-5-5v10m12-4h1m5-5h1',
back:'M22 8L6 24l16 16M6 24h36',
book:'M4 8q12-2 20 4 8-6 20-4v30q-12-2-20 4-8-6-20-4ZM24 12v30',
home:'M4 22L24 4l20 18M10 17v25h28V17M20 41V28h8v13'
};
export const icon=(k)=>'<svg aria-hidden="true" viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="'+(k==='pause'?5:2.35)+'" stroke-linejoin="round" stroke-linecap="round"><path d="'+paths[k]+'"/></svg>';
export const seal='<svg class="logo" viewBox="0 0 120 120" fill="none" stroke="currentColor"><circle cx="60" cy="60" r="40"/><circle cx="60" cy="60" r="34" stroke-width="2"/><path d="M60 1L65 42 90 20 70 47 119 60 70 64 60 119 50 64 1 60 50 47 30 20 55 42Z"/><path fill="currentColor" d="M60 11l4 36 16 10-16 1-4 49-4-49-16-1 16-10Z"/><circle cx="60" cy="54" r="4" fill="#17131c"/><path d="M20 94L47 70M100 94L73 70M60 0v20M60 100v20"/></svg>';
