window.WPP_AI_GUESS.register("V4", "13329", "SMSG", "OP_59260", {
  opcode: "OP_59260",
  guessedName: "SMSG_DURABILITY_DAMAGE_DEATH",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 4 > bytes.length) return null;
    fields.push(["Percent", ${readI32(bytes, off)}]); off += 4;
    return {
      title: "SMSG_DURABILITY_DAMAGE_DEATH [59260 / 0xE77C] (V4 / Build 13329 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
