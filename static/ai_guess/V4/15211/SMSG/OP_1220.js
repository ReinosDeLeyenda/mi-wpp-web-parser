window.WPP_AI_GUESS.register("V4", "15211", "SMSG", "OP_1220", {
  opcode: "OP_1220",
  guessedName: "SMSG_GUILD_REPUTATION_WEEKLY_CAP",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 4 > bytes.length) return null;
    fields.push(["Cap", ${readU32(bytes, off)} (0x${readU32(bytes, off).toString(16).toUpperCase().padStart(8, '0')})]); off += 4;
    return {
      title: "SMSG_GUILD_REPUTATION_WEEKLY_CAP [1220 / 0x04C4] (V4 / Build 15211 - WPP Verified)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
