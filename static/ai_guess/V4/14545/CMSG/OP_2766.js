window.WPP_AI_GUESS.register("V4", "14545", "CMSG", "OP_2766", {
  opcode: "OP_2766",
  guessedName: "CMSG_CANCEL_TEMP_ENCHANTMENT",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 4 > bytes.length) return null;
    fields.push(["Slot", ${readU32(bytes, off)} (0x${readU32(bytes, off).toString(16).toUpperCase().padStart(8, '0')})]); off += 4;
    return {
      title: "CMSG_CANCEL_TEMP_ENCHANTMENT [2766 / 0x0ACE] (V4 / Build 14545 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
