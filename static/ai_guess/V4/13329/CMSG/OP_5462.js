window.WPP_AI_GUESS.register("V4", "13329", "CMSG", "OP_5462", {
  opcode: "OP_5462",
  guessedName: "CMSG_AUTOSTORE_BANK_ITEM",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 1 > bytes.length) return null;
    fields.push(["Bag", ${bytes[off]}]); off += 1;
    if (off + 1 > bytes.length) return null;
    fields.push(["Slot", ${bytes[off]}]); off += 1;
    return {
      title: "CMSG_AUTOSTORE_BANK_ITEM [5462 / 0x1556] (V4 / Build 13329 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
