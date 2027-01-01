window.WPP_AI_GUESS.register("V5", "16309", "CMSG", "OP_1385", {
  opcode: "OP_1385",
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
      title: "CMSG_AUTO_STORE_BAG_ITEM [1385 / 0x0569] (V5 / Build 16309 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
