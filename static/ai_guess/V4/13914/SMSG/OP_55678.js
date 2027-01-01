window.WPP_AI_GUESS.register("V4", "13914", "SMSG", "OP_55678", {
  opcode: "OP_55678",
  guessedName: "SMSG_ENABLE_BARBER_SHOP",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 1 > bytes.length) return null;
    fields.push(["CustomizationScope", ${bytes[off]}]); off += 1;
    return {
      title: "SMSG_ENABLE_BARBER_SHOP [55678 / 0xD97E] (V4 / Build 13914 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
