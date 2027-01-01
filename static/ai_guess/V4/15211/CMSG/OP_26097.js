window.WPP_AI_GUESS.register("V4", "15211", "CMSG", "OP_26097", {
  opcode: "OP_26097",
  guessedName: "CMSG_CANCEL_TEMP_ENCHANTMENT",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 4 > bytes.length) return null;
    fields.push(["Slot", ${readU32(bytes, off)} (0x${readU32(bytes, off).toString(16).toUpperCase().padStart(8, '0')})]); off += 4;
    return {
      title: "CMSG_CANCEL_TEMP_ENCHANTMENT [26097 / 0x65F1] (V4 / Build 15211 - WPP Verified)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
