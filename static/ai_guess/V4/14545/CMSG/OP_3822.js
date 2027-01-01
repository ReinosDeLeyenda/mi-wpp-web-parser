window.WPP_AI_GUESS.register("V4", "14545", "CMSG", "OP_3822", {
  opcode: "OP_3822",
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
      title: "CMSG_AUTO_STORE_BAG_ITEM [3822 / 0x0EEE] (V4 / Build 14545 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
