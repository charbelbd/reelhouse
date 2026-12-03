import { CloudLightning, CloudRain, Cloud, Snowflake, Sun, ThermometerSnowflake, ThermometerSun } from 'lucide-react'
import { PageHeader } from '../components/Ui'
import WeatherPicks from '../components/WeatherPicks'
import { useTitle } from '../lib/hooks'

const MOODS = [
  ['clear', 'Clear skies', Sun, 'Comedy, adventure, romance', 'Light and fun picks.'],
  ['hot', 'Hot', ThermometerSun, 'Action, adventure, science fiction', 'Big adventures while you stay cool.'],
  ['cloudy', 'Cloudy', Cloud, 'Mystery, crime, drama', 'Grey skies suit a good mystery.'],
  ['rainy', 'Rainy', CloudRain, 'Drama, romance, mystery', 'Something heartfelt or mysterious.'],
  ['stormy', 'Stormy', CloudLightning, 'Thriller, horror, mystery', 'Thunder outside, tension inside.'],
  ['cold', 'Cold', ThermometerSnowflake, 'Drama, family, animation', 'A comforting story to warm up.'],
  ['snowy', 'Snowy', Snowflake, 'Family, animation, fantasy', 'Blanket, warm drink, classics.'],
]

export default function Weather() {
  useTitle('Weather picks')
  return (
    <div className="container page">
      <PageHeader title="Weather picks" description="Films chosen for the sky outside your window right now. Logged in, they’re matched to your taste too." />
      <WeatherPicks compact />
      <section className="section">
        <div className="section-head"><div><h2>How the weather changes your picks</h2><p>We check the live weather, find its mood, then look for films in these genres.</p></div></div>
        <ul className="wx-moods">
          {MOODS.map(([m, label, Icon, genres, tip]) => (
            <li key={m} className="card" data-mood={m}>
              <span className="wx-moods__icon"><Icon size={20} aria-hidden /></span>
              <strong>{label}</strong>
              <span className="wx-moods__genres">{genres}</span>
              <span className="text-xs subtle">{tip}</span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}
