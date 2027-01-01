window.WPP_AI_GUESS.register("V4", "15595", "SMSG", "OP_12471", {
  opcode: "OP_12471",
  guessedName: "SMSG_GUILD_REPUTATION_WEEKLY_CAP",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 4 > bytes.length) return null;
    fields.push(["Cap", ${readU32(bytes, off)} (0x${readU32(bytes, off).toString(16).toUpperCase().padStart(8, '0')})]); off += 4;
    return {
      title: "SMSG_GUILD_REPUTATION_WEEKLY_CAP [12471 / 0x30B7] (V4 / Build 15595 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
