import { SunIcon, ChatIcon, NotesIcon, PipelineIcon } from './Icons.jsx';

const tabs = [
  { id: 'today', label: 'Today', Icon: SunIcon },
  { id: 'chat', label: 'Chat', Icon: ChatIcon },
  { id: 'notes', label: 'Field notes', Icon: NotesIcon },
  { id: 'pipeline', label: 'Pipeline', Icon: PipelineIcon }
];

export default function TabBar({ tab, setTab }) {
  return (
    <nav className="tabbar" aria-label="Main">
      {tabs.map(({ id, label, Icon }) => (
        <button
          key={id}
          className="tab"
          aria-current={tab === id ? 'page' : undefined}
          onClick={() => setTab(id)}
        >
          <Icon />
          {label}
        </button>
      ))}
    </nav>
  );
}
