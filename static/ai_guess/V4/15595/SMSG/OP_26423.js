window.WPP_AI_GUESS.register("V4", "15595", "SMSG", "OP_26423", {
  opcode: "OP_26423",
  guessedName: "SMSG_SET_FACTION_NOT_VISIBLE",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 4 > bytes.length) return null;
    fields.push(["FactionIndex", ${readU32(bytes, off)} (0x${readU32(bytes, off).toString(16).toUpperCase().padStart(8, '0')})]); off += 4;
    return {
      title: "SMSG_SET_FACTION_NOT_VISIBLE [26423 / 0x6737] (V4 / Build 15595 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
