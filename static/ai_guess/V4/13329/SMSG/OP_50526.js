window.WPP_AI_GUESS.register("V4", "13329", "SMSG", "OP_50526", {
  opcode: "OP_50526",
  guessedName: "SMSG_ENABLE_BARBER_SHOP",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 1 > bytes.length) return null;
    fields.push(["CustomizationScope", ${bytes[off]}]); off += 1;
    return {
      title: "SMSG_ENABLE_BARBER_SHOP [50526 / 0xC55E] (V4 / Build 13329 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
