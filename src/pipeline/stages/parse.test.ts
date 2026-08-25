import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ParseStageError, parseStage } from './parse.ts';

function u8(value: number): Buffer {
  const buf = Buffer.alloc(1);
  buf.writeUInt8(value, 0);
  return buf;
}

function i16le(value: number): Buffer {
  const buf = Buffer.alloc(2);
  buf.writeInt16LE(value, 0);
  return buf;
}

function i32le(value: number): Buffer {
  const buf = Buffer.alloc(4);
  buf.writeInt32LE(value, 0);
  return buf;
}

function u32le(value: number): Buffer {
  const buf = Buffer.alloc(4);
  buf.writeUInt32LE(value, 0);
  return buf;
}

function i64le(value: bigint): Buffer {
  const buf = Buffer.alloc(8);
  buf.writeBigInt64LE(value, 0);
  return buf;
}

function encodeUleb128(value: number): Buffer {
  const bytes: number[] = [];
  let remaining = value;
  do {
    const low7 = remaining & 0x7f;
    remaining >>>= 7;
    bytes.push(remaining !== 0 ? low7 | 0x80 : low7);
  } while (remaining !== 0);
  return Buffer.from(bytes);
}

function osuString(value: string): Buffer {
  if (value.length === 0) {
    return u8(0x00);
  }
  const bytes = Buffer.from(value, 'utf8');
  return Buffer.concat([u8(0x0b), encodeUleb128(bytes.length), bytes]);
}

// Builds a spec-compliant .osr with an empty (zero-length) replay data
// block, so no LZMA decoding is involved: header-only, still genuine.
function buildValidOsr(): Buffer {
  return Buffer.concat([
    u8(0), // mode: osu!standard
    i32le(20250101), // version
    osuString(''), // beatmapMd5
    osuString('TestPlayer'), // playerName
    osuString(''), // replayMd5
    i16le(500), // count300
    i16le(10), // count100
    i16le(0), // count50
    i16le(50), // countGeki
    i16le(5), // countKatu
    i16le(0), // countMiss
    i32le(1000000), // score
    i16le(500), // maxCombo
    u8(1), // perfect
    u32le(0), // mods
    osuString(''), // lifeBarGraph
    i64le(637000000000000000n), // timestamp
    i32le(0), // compressedLength: no frame data
    i64le(123456789012345n), // scoreId
  ]);
}

test('parseStage parses a genuine .osr fixture', async () => {
  const replay = await parseStage(buildValidOsr());

  assert.equal(replay.header.playerName, 'TestPlayer');
  assert.equal(replay.header.count300, 500);
  assert.equal(replay.header.maxCombo, 500);
  assert.equal(replay.header.perfect, true);
  assert.equal(replay.header.scoreId, 123456789012345n);
  assert.equal(replay.frames.times.length, 0);
  assert.equal(replay.rngSeed, null);
});

test('parseStage wraps a truncated .osr into ParseStageError', async () => {
  const truncated = buildValidOsr().subarray(0, 3);

  await assert.rejects(
    parseStage(truncated),
    (error: unknown) => {
      assert.ok(error instanceof ParseStageError);
      assert.equal(error.code, 'ERR_OSR_HEADER_TRUNCATED');
      assert.ok(error.cause instanceof Error);
      return true;
    },
  );
});
