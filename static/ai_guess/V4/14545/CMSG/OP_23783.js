window.WPP_AI_GUESS.register("V4", "14545", "CMSG", "OP_23783", {
  opcode: "OP_23783",
  guessedName: "CMSG_SWAP_INV_ITEM",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 1 > bytes.length) return null;
    fields.push(["Slot 1", ${bytes[off]}]); off += 1;
    if (off + 1 > bytes.length) return null;
    fields.push(["Slot 2", ${bytes[off]}]); off += 1;
    return {
      title: "CMSG_SWAP_INV_ITEM [23783 / 0x5CE7] (V4 / Build 14545 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
