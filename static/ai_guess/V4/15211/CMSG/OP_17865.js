window.WPP_AI_GUESS.register("V4", "15211", "CMSG", "OP_17865", {
  opcode: "OP_17865",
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
      title: "CMSG_AUTO_STORE_BAG_ITEM [17865 / 0x45C9] (V4 / Build 15211 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
