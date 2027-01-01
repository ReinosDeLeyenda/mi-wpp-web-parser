window.WPP_AI_GUESS.register("V4", "13596", "CMSG", "OP_64940", {
  opcode: "OP_64940",
  guessedName: "CMSG_SPLIT_ITEM",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 1 > bytes.length) return null;
    fields.push(["FromPackSlot", ${bytes[off]}]); off += 1;
    if (off + 1 > bytes.length) return null;
    fields.push(["FromSlot", ${bytes[off]}]); off += 1;
    if (off + 1 > bytes.length) return null;
    fields.push(["ToPackSlot", ${bytes[off]}]); off += 1;
    if (off + 1 > bytes.length) return null;
    fields.push(["ToSlot", ${bytes[off]}]); off += 1;
    if (off + 4 > bytes.length) return null;
    fields.push(["Quantity", ${readI32(bytes, off)}]); off += 4;
    return {
      title: "CMSG_SPLIT_ITEM [64940 / 0xFDAC] (V4 / Build 13596 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
