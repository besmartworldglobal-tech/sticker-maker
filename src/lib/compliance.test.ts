import { test, expect } from 'vitest'
import { checkSticker, checkPack } from './compliance'
const ok={bytes:50000,width:512,height:512,emojis:['😀']}
test('valid sticker',()=>expect(checkSticker(ok)).toEqual([]))
test('size limit',()=>expect(checkSticker({...ok,bytes:100*1024+1})).toHaveLength(1))
test('dimensions',()=>expect(checkSticker({...ok,width:500})).toHaveLength(1))
test('emoji count',()=>{expect(checkSticker({...ok,emojis:[]})).toHaveLength(1);expect(checkSticker({...ok,emojis:['a','b','c','d']})).toHaveLength(1)})
test('pack min 3',()=>expect(checkPack({name:'a',author:'b',stickers:[ok,ok]})[0]).toMatch('2 of 3'))
test('pack max 30',()=>expect(checkPack({name:'a',author:'b',stickers:Array(31).fill(ok)})).toContain('Max 30 stickers per pack.'))
test('name+author',()=>expect(checkPack({name:'',author:'',stickers:Array(3).fill(ok)})).toHaveLength(2))
test('valid pack',()=>expect(checkPack({name:'a',author:'b',stickers:Array(3).fill(ok)})).toEqual([]))
