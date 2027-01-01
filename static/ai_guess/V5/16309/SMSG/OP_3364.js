window.WPP_AI_GUESS.register("V5", "16309", "SMSG", "OP_3364", {
  opcode: "OP_3364",
  guessedName: "SMSG_COMBAT_EVENT_FAILED",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    const pg_8 = readPackedGuid(bytes, off); if (!pg_8) return null;
    fields.push(["AttackerGUID", pg_9.formatted]); off = pg_9.offset;
    const pg_10 = readPackedGuid(bytes, off); if (!pg_10) return null;
    fields.push(["VictimGUID", pg_11.formatted]); off = pg_11.offset;
    if (off + 4 > bytes.length) return null;
    fields.push(["NowDead", ${readI32(bytes, off)}]); off += 4;
    return {
      title: "SMSG_COMBAT_EVENT_FAILED [3364 / 0x0D24] (V5 / Build 16309 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
