window.WPP_AI_GUESS.register("V4", "13596", "SMSG", "OP_62952", {
  opcode: "OP_62952",
  guessedName: "SMSG_ADD_RUNE_POWER",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 4 > bytes.length) return null;
    fields.push(["Mask?", ${readU32(bytes, off)} (0x${readU32(bytes, off).toString(16).toUpperCase().padStart(8, '0')})]); off += 4;
    return {
      title: "SMSG_ADD_RUNE_POWER [62952 / 0xF5E8] (V4 / Build 13596 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
