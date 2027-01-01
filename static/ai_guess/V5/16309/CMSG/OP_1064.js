window.WPP_AI_GUESS.register("V5", "16309", "CMSG", "OP_1064", {
  opcode: "OP_1064",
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
      title: "CMSG_SWAP_INV_ITEM [1064 / 0x0428] (V5 / Build 16309 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
