window.WPP_AI_GUESS.register("V4", "14333", "CMSG", "OP_32362", {
  opcode: "OP_32362",
  guessedName: "CMSG_AUTO_STORE_BAG_ITEM",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 1 > bytes.length) return null;
    fields.push(["ContainerSlotB", ${bytes[off]}]); off += 1;
    if (off + 1 > bytes.length) return null;
    fields.push(["ContainerSlotA", ${bytes[off]}]); off += 1;
    if (off + 1 > bytes.length) return null;
    fields.push(["SlotA", ${bytes[off]}]); off += 1;
    return {
      title: "CMSG_AUTO_STORE_BAG_ITEM [32362 / 0x7E6A] (V4 / Build 14333 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
