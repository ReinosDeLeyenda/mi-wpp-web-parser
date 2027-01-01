window.WPP_AI_GUESS.register("V5", "18291", "SMSG", "OP_4642", {
  opcode: "OP_4642",
  guessedName: "SMSG_ENABLE_BARBER_SHOP",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 1 > bytes.length) return null;
    fields.push(["CustomizationScope", ${bytes[off]}]); off += 1;
    return {
      title: "SMSG_ENABLE_BARBER_SHOP [4642 / 0x1222] (V5 / Build 18291 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
