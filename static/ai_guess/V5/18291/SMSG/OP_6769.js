window.WPP_AI_GUESS.register("V5", "18291", "SMSG", "OP_6769", {
  opcode: "OP_6769",
  guessedName: "SMSG_GUILD_REPUTATION_WEEKLY_CAP",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 4 > bytes.length) return null;
    fields.push(["Cap", ${readU32(bytes, off)} (0x${readU32(bytes, off).toString(16).toUpperCase().padStart(8, '0')})]); off += 4;
    return {
      title: "SMSG_GUILD_REPUTATION_WEEKLY_CAP [6769 / 0x1A71] (V5 / Build 18291 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
