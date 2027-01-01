window.WPP_AI_GUESS.register("V4", "13596", "SMSG", "OP_14312", {
  opcode: "OP_14312",
  guessedName: "SMSG_ENABLE_BARBER_SHOP",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 1 > bytes.length) return null;
    fields.push(["CustomizationScope", ${bytes[off]}]); off += 1;
    return {
      title: "SMSG_ENABLE_BARBER_SHOP [14312 / 0x37E8] (V4 / Build 13596 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
