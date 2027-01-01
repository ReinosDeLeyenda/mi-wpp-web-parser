window.WPP_AI_GUESS.register("V4", "15595", "SMSG", "OP_11542", {
  opcode: "OP_11542",
  guessedName: "SMSG_ENABLE_BARBER_SHOP",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 1 > bytes.length) return null;
    fields.push(["CustomizationScope", ${bytes[off]}]); off += 1;
    return {
      title: "SMSG_ENABLE_BARBER_SHOP [11542 / 0x2D16] (V4 / Build 15595 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
