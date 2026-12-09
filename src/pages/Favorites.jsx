import { useEffect, useState } from 'react'
import { useApp } from '../state.jsx'
import { supabase } from '../lib/supabase.js'
import { LISTING_COLS } from '../lib/query.js'
import { ListingCard, CompareBar, Empty, Loading, SkeletonCards } from '../components/UI.jsx'

export default function Favorites() {
  const { t, favs, favsReady } = useApp()
  const [list, setList] = useState(null)
  const key = [...favs].sort((a, b) => a - b).join(',')
  useEffect(() => {
    if (!favsReady) return
    if (!key) { setList([]); return }
    let live = true
    supabase.from('listings').select(LISTING_COLS).in('id', key.split(',').map(Number)).then(({ data }) => live && setList(data || []))
    return () => { live = false }
  }, [key, favsReady])
  return (
    <>
      <div className="bar"><h1>{t('favs')}</h1></div>
      <div className="scr"><div className="pad"><div className="list">
        {list === null ? <SkeletonCards /> : list.length ? list.map((p) => <ListingCard key={p.id} p={p} />) : <Empty icon="heart">{t('favAdd')}</Empty>}
      </div></div></div>
      <CompareBar />
    </>
  )
}
