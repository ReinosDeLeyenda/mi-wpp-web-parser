window.WPP_AI_GUESS.register("V4", "15211", "CMSG", "OP_11633", {
  opcode: "OP_11633",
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
      title: "CMSG_AUTOSTORE_BANK_ITEM [11633 / 0x2D71] (V4 / Build 15211 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
