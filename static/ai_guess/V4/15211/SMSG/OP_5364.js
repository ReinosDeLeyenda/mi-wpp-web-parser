window.WPP_AI_GUESS.register("V4", "15211", "SMSG", "OP_5364", {
  opcode: "OP_5364",
  guessedName: "SMSG_ARENA_TEAM_COMMAND_RESULT",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 4 > bytes.length) return null;
    fields.push(["Action", ${readU32(bytes, off)} (0x${readU32(bytes, off).toString(16).toUpperCase().padStart(8, '0')})]); off += 4;
    let sEnd_10 = off; while (sEnd_10 < bytes.length && bytes[sEnd_10] !== 0) sEnd_10++;
    if (sEnd_11 >= bytes.length) return null;
    fields.push(["Team Name", new TextDecoder('utf-8').decode(bytes.slice(off, sEnd_12))]); off = sEnd_12 + 1;
    let sEnd_13 = off; while (sEnd_13 < bytes.length && bytes[sEnd_13] !== 0) sEnd_13++;
    if (sEnd_14 >= bytes.length) return null;
    fields.push(["Player Name", new TextDecoder('utf-8').decode(bytes.slice(off, sEnd_15))]); off = sEnd_15 + 1;
    if (off + 4 > bytes.length) return null;
    fields.push(["ErrorId", ${readU32(bytes, off)} (0x${readU32(bytes, off).toString(16).toUpperCase().padStart(8, '0')})]); off += 4;
    return {
      title: "SMSG_ARENA_TEAM_COMMAND_RESULT [5364 / 0x14F4] (V4 / Build 15211 - WPP Verified)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
