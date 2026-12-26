// The front comes in two metals, dark and light. The choice stays on this device.
{
  const root = document.documentElement, set = (v) => { root.dataset.skin = v; try { localStorage.setItem('skin', v); } catch (e) {} };
  let v = 'dark'; try { v = localStorage.getItem('skin') || v; } catch (e) {}
  root.dataset.skin = v;
  document.addEventListener('click', (e) => { if (e.target.closest('#skin')) set(root.dataset.skin === 'light' ? 'dark' : 'light'); });
}
