window.WPP_AI_GUESS.register("V5", "16309", "SMSG", "OP_2401", {
  opcode: "OP_2401",
  guessedName: "SMSG_DURABILITY_DAMAGE_DEATH",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 4 > bytes.length) return null;
    fields.push(["Percent", ${readI32(bytes, off)}]); off += 4;
    return {
      title: "SMSG_DURABILITY_DAMAGE_DEATH [2401 / 0x0961] (V5 / Build 16309 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
