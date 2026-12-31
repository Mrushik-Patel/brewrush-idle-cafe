// Same bound SQL for SQLite development and Cloudflare D1 production.
export function worldStore(db){
  const select='id,snapshot,cafe_count,factory_count,property_count,updated_at';
  return {
    async own(hash,cutoff){return db.first('SELECT '+select+' FROM world_cities WHERE token_hash=? AND updated_at>=?',hash,cutoff);},
    async visit(id,cutoff){return db.first('SELECT '+select+' FROM world_cities WHERE id=? AND updated_at>=?',id,cutoff);},
    async list(cutoff,before,afterId){
      return db.all('SELECT id,cafe_count,factory_count,property_count,updated_at FROM world_cities WHERE updated_at>=? AND (updated_at<? OR (updated_at=? AND id<?)) ORDER BY updated_at DESC,id DESC LIMIT 21',cutoff,before,before,afterId);
    },
    async publish({id,hash,snapshot,summary,now,minUpdate,cutoff}){
      // Atomic update by the secret-derived unique key. A visitor's public ID
      // is never accepted as write authority; concurrent refreshes cannot fork.
      const row=await db.first(`INSERT INTO world_cities(id,token_hash,snapshot,cafe_count,factory_count,property_count,updated_at) VALUES(?,?,?,?,?,?,?)
        ON CONFLICT(token_hash) DO UPDATE SET snapshot=excluded.snapshot,cafe_count=excluded.cafe_count,factory_count=excluded.factory_count,property_count=excluded.property_count,updated_at=excluded.updated_at
        WHERE world_cities.updated_at<=? RETURNING ${select}`,id,hash,JSON.stringify(snapshot),summary.cafes,summary.factories,summary.properties,now,minUpdate);
      return row;
    },
    async remove(hash){await db.run('DELETE FROM world_cities WHERE token_hash=?',hash);},
    async prune(cutoff){await db.run('DELETE FROM world_cities WHERE updated_at<?',cutoff);}
  };
}
