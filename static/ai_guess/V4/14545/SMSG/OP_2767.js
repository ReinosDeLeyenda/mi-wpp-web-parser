window.WPP_AI_GUESS.register("V4", "14545", "SMSG", "OP_2767", {
  opcode: "OP_2767",
  guessedName: "SMSG_DURABILITY_DAMAGE_DEATH",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 4 > bytes.length) return null;
    fields.push(["Percent", ${readI32(bytes, off)}]); off += 4;
    return {
      title: "SMSG_DURABILITY_DAMAGE_DEATH [2767 / 0x0ACF] (V4 / Build 14545 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
