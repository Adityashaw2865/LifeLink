export default function Footer() {
  return (
    <footer><div className="wrap row" style={{ justifyContent: 'space-between' }}>
      <span>© {new Date().getFullYear()} LifeLink · Guided by THOTA 1994 · NOTTO / SOTTO</span>
      <span className="disc">Educational project. Not for real medical use.</span>
      <div style={{ flexBasis: '100%', textAlign: 'center', paddingTop: 16, borderTop: '1px solid var(--line)' }}>Built by <b>Aditya</b> <span style={{ color: 'var(--acc)' }}>♥</span> with love</div>
    </div></footer>
  );
}
