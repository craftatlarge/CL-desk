// The page with the side panel and the phone frame, shared by the real app screens.
export default function Shell({ children }) {
  return (
    <div className="page">
      <aside className="pitch">
        <span className="by">From CRAFT@Large</span>
        <h1>C@L Desk</h1>
        <p>People · Places · Products · Programs. The organizing work around co-making, in one place.</p>
        <p className="fine">It takes time for place making.<br />It takes people to make a place.<br />Access to a place with the right people can build good products.</p>
      </aside>
      <div className="phone">{children}</div>
    </div>
  );
}
