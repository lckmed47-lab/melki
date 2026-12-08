import { useEffect, useState } from 'react'
import { useApp } from '../state.jsx'
import { supabase } from '../lib/supabase.js'
import { LISTING_COLS } from '../lib/query.js'
import { ListingCard, CompareBar, Empty, Loading } from '../components/UI.jsx'

export default function Favorites() {
  const { t, favs } = useApp()
  const [list, setList] = useState(null)
  useEffect(() => {
    const ids = [...favs]
    if (!ids.length) { setList([]); return }
    supabase.from('listings').select(LISTING_COLS).in('id', ids).then(({ data }) => setList(data || []))
  }, [favs])
  return (
    <>
      <div className="bar"><h1>{t('favs')}</h1></div>
      <div className="scr"><div className="pad"><div className="list">
        {list === null ? <Loading /> : list.length ? list.map((p) => <ListingCard key={p.id} p={p} />) : <Empty icon="heart">{t('favAdd')}</Empty>}
      </div></div></div>
      <CompareBar />
    </>
  )
}
