import { describe, expect, it } from 'vitest';
import { normalize, SEARCH_ENTRIES, searchBodies } from './bodySearch';

const ids = (query: string) => searchBodies(query).map((e) => e.id);

describe('Suche', () => {
  it('normalisiert Groß- und Kleinschreibung, Akzente und ß', () => {
    expect(normalize('  Ganymed ')).toBe('ganymed');
    expect(normalize('José')).toBe('jose');
    expect(normalize('Straße')).toBe('strasse');
  });

  it('findet jeden wählbaren Körper unter seinem Namen zuerst', () => {
    for (const entry of SEARCH_ENTRIES) expect(ids(entry.name)[0], entry.name).toBe(entry.id);
  });

  it('findet Monde deutsch und englisch', () => {
    expect(ids('Ganymed')[0]).toBe('ganymede');
    expect(ids('ganymede')[0]).toBe('ganymede');
    expect(ids('Callisto')[0]).toBe('callisto');
    expect(ids('Erdmond')[0]).toBe('moon');
  });

  it('nennt den Planeten oder Zwergplaneten eines Monds', () => {
    expect(searchBodies('Titan')[0]?.hint).toBe('Mond des Saturn');
    expect(searchBodies('Charon')[0]?.hint).toBe('Mond des Pluto');
    expect(searchBodies('Dysnomia')[0]?.hint).toBe('Mond der Eris');
    expect(searchBodies('Mond')[0]?.hint).toBe('Mond der Erde');
    expect(searchBodies('Halley')[0]?.hint).toBe('Komet');
  });

  it('Anfang vor Wortanfang vor Teilwort', () => {
    // Erst Namen, die mit „ma“ beginnen (auch „Magellansche Wolke“ für beide Wolken),
    // dann Van Maanens Stern (Wortanfang), dann Mimas und die Sterne, in denen „ma“
    // nur vorkommt; höchstens acht Treffer
    expect(ids('ma')).toEqual([
      'mars',
      'makemake',
      'lmc',
      'smc',
      'van-maanen',
      'mimas',
      'proxima',
      'alpha-cen-b',
    ]);
    expect(ids('komet')).toEqual(['halley']);
    expect(ids('rop')).toEqual(['europa']);
  });

  it('verzeiht ab vier Buchstaben einen Tippfehler', () => {
    expect(ids('Jupter')[0]).toBe('jupiter');
    expect(ids('Kalisto')[0]).toBe('callisto');
    expect(ids('Satrun')[0]).toBe('saturn');
    expect(ids('Nepun')[0]).toBe('neptune');
    expect(ids('Eri')).toEqual(['eris', 'epsilon-eridani']);
  });

  it('findet Sonne und Nachbarsterne, deutsch und englisch', () => {
    expect(ids('sonne')[0]).toBe('sun');
    expect(ids('Wega')).toEqual(['vega']);
    expect(ids('Vega')).toEqual(['vega']);
    expect([...ids('alpha')].sort()).toEqual(['alpha-cen-a', 'alpha-cen-b']);
    expect(ids('Barnard')[0]).toBe('barnard');
  });

  it('findet Sonden und Bereiche jenseits der Planeten', () => {
    expect(ids('voyager')).toEqual(['voyager1', 'voyager2']);
    expect(searchBodies('Voyager 2')[0]?.hint).toBe('Raumsonde');
    expect(ids('Heliopause')[0]).toBe('heliosphere');
    expect(ids('Oortsche Wolke')[0]).toBe('oort');
    expect(ids('oort cloud')[0]).toBe('oort');
    expect(ids('Planet X')[0]).toBe('planet9');
    expect(ids('Planet Nine')[0]).toBe('planet9');
    expect(searchBodies('planet neun')[0]?.hint).toBe('hypothetisch');
  });

  it('findet die Milchstraße unter mehreren Namen', () => {
    expect(ids('Milchstrasse')[0]).toBe('milkyway');
    expect(ids('milky way')[0]).toBe('milkyway');
    expect(ids('Galaxis')[0]).toBe('milkyway');
    expect(ids('Sagittarius A')[0]).toBe('milkyway');
    expect(searchBodies('Milchstraße')[0]?.hint).toBe('Galaxie, als Modell');
  });

  it('findet die Galaxien der Lokalen Gruppe', () => {
    expect(ids('Andromeda')[0]).toBe('andromeda');
    expect(ids('M31')[0]).toBe('andromeda');
    expect(ids('Dreiecksnebel')[0]).toBe('triangulum');
    expect(ids('M33')[0]).toBe('triangulum');
    expect([...ids('Magellan')].sort()).toEqual(['lmc', 'smc']);
    expect(ids('NGC 6822')[0]).toBe('barnard-galaxy');
    expect(searchBodies('Leo I')[0]?.hint).toBe('Zwerggalaxie');
  });

  it('liefert nichts für leere Eingaben oder Unbekanntes', () => {
    expect(searchBodies('   ')).toEqual([]);
    expect(searchBodies('Tatooine')).toEqual([]);
  });
});
