window.WPP_AI_GUESS.register("V4", "14333", "SMSG", "OP_48806", {
  opcode: "OP_48806",
  guessedName: "SMSG_DURABILITY_DAMAGE_DEATH",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 4 > bytes.length) return null;
    fields.push(["Percent", ${readI32(bytes, off)}]); off += 4;
    return {
      title: "SMSG_DURABILITY_DAMAGE_DEATH [48806 / 0xBEA6] (V4 / Build 14333 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
