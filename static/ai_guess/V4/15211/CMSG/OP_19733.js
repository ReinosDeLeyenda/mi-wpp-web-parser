window.WPP_AI_GUESS.register("V4", "15211", "CMSG", "OP_19733", {
  opcode: "OP_19733",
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
      title: "CMSG_SWAP_INV_ITEM [19733 / 0x4D15] (V4 / Build 15211 - WPP Verified)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
