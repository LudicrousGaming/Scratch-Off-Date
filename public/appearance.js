(() => {
 const key = 'date.appearance';
 const options = ['device', 'light', 'dark'];
 const system = window.matchMedia('(prefers-color-scheme: dark)');
 let preference = 'device';
 function read() {
   try { const value = localStorage.getItem(key); preference = options.includes(value) ? value : 'device'; } catch {}
 }
 function apply() {
   const dark = preference === 'dark' || (preference === 'device' && system.matches);
   document.documentElement.dataset.theme = dark ? 'dark' : 'light';
   document.querySelector('meta[name="theme-color"]').content = dark ? '#171d25' : '#f3efe7';
   const select = document.querySelector('#appearance');
   if (select) select.value = preference;
 }
 read(); apply();
 system.addEventListener('change', apply);
 window.addEventListener('storage', event => { if (!event.key || event.key === key) { read(); apply(); } });
 window.addEventListener('pageshow', () => { read(); apply(); });
 document.addEventListener('DOMContentLoaded', () => {
   apply();
   document.querySelector('#appearance')?.addEventListener('change', event => {
     preference = event.target.value;
     try { localStorage.setItem(key, preference); } catch {}
     apply();
   });
 });
})();
