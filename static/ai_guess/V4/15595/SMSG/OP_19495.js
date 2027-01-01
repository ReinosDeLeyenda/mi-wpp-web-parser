window.WPP_AI_GUESS.register("V4", "15595", "SMSG", "OP_19495", {
  opcode: "OP_19495",
  guessedName: "SMSG_DURABILITY_DAMAGE_DEATH",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 4 > bytes.length) return null;
    fields.push(["Percent", ${readI32(bytes, off)}]); off += 4;
    return {
      title: "SMSG_DURABILITY_DAMAGE_DEATH [19495 / 0x4C27] (V4 / Build 15595 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
