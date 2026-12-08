import mandala from './assets/Ornate Crimson Damask Mandala.webp'
import Header from './components/Header.jsx'

function App() {
  return (
    <div className="flex h-dvh w-full items-end justify-center overflow-hidden bg-white">
      <div className="relative h-dvh w-fit max-w-full">
        <img
          src={mandala}
          alt="Crimson damask mandala"
          className="block h-dvh w-auto max-w-full object-contain object-bottom"
        />
        <Header />
      </div>
    </div>
  )
}

export default App
