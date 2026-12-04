import { HashRouter, NavLink, Route, Routes } from 'react-router-dom'
import { RestTimerProvider } from './hooks/RestTimerProvider'
import Exercises from './screens/Exercises'
import History from './screens/History'
import Home from './screens/Home'
import RunForm from './screens/RunForm'
import Settings from './screens/Settings'
import Stats from './screens/Stats'
import TemplateEditor from './screens/TemplateEditor'
import Templates from './screens/Templates'
import Workout from './screens/Workout'

const tabs = [
  ['/', 'Início'],
  ['/historico', 'Histórico'],
  ['/estatisticas', 'Estatísticas'],
  ['/fichas', 'Fichas'],
] as const

export default function App() {
  return (
    <HashRouter>
      <RestTimerProvider>
      <main>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/treino/:id" element={<Workout />} />
          <Route path="/corrida/:id?" element={<RunForm />} />
          <Route path="/historico" element={<History />} />
          <Route path="/estatisticas" element={<Stats />} />
          <Route path="/fichas" element={<Templates />} />
          <Route path="/fichas/:id" element={<TemplateEditor />} />
          <Route path="/exercicios" element={<Exercises />} />
          <Route path="/ajustes" element={<Settings />} />
        </Routes>
      </main>
      <nav className="tabbar">
        {tabs.map(([to, label]) => (
          <NavLink key={to} to={to} end={to === '/'}>{label}</NavLink>
        ))}
      </nav>
      </RestTimerProvider>
    </HashRouter>
  )
}
